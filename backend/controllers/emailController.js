const OpenAI = require('openai');
const User = require('../models/User');
const EmailHistory = require('../models/EmailHistory');

const getOpenAIClient = () => new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

// Build prompt for cold email
const buildColdEmailPrompt = (inputs) => {
  const { targetPersona, companyName, industry, painPoint, offer, valueProp, cta, tone, emailLength, prospectName, role, linkedinBio, campaignGoal } = inputs;
  
  const lengthGuide = {
    short: '80-100 words',
    medium: '100-130 words',
    long: '130-160 words'
  };
  
  return `You are an expert B2B cold email copywriter. Generate a highly personalized, conversion-optimized cold email.

Target: ${prospectName || targetPersona || 'Decision Maker'} ${role ? `(${role})` : ''}
Company: ${companyName || 'Target Company'}
Industry: ${industry || 'Technology'}
Pain Point: ${painPoint || 'operational inefficiencies'}
Offer: ${offer || 'our solution'}
Value Proposition: ${valueProp || 'saves time and increases revenue'}
CTA: ${cta || 'Schedule a 15-minute call'}
Tone: ${tone || 'professional'}
Campaign Goal: ${campaignGoal || 'Book Meeting'}
${linkedinBio ? `Context: ${linkedinBio}` : ''}

Requirements:
- Length: ${lengthGuide[emailLength] || '100-130 words'}
- Tone: ${tone || 'professional'} but human, never robotic
- DO NOT start with "I hope this email finds you well" or any generic opener
- Start with a personalized hook related to their company or industry
- Focus on THEIR pain, not your product features
- One clear CTA at the end
- No spam trigger words
- No attachments mentioned
- Sound like it was written by a human, not AI

Return ONLY valid JSON in this exact format, no markdown:
{
  "subject": "compelling subject line under 50 chars",
  "body": "the full email body",
  "preview": "first 100 chars of email"
}`;
};

const buildFollowUpPrompt = (originalEmail, inputs, followUpNumber) => {
  return `You are an expert B2B cold email copywriter. Generate follow-up email #${followUpNumber} for a cold outreach sequence.

Original email context:
- Prospect: ${inputs.prospectName || inputs.targetPersona}
- Company: ${inputs.companyName}
- Offer: ${inputs.offer}
- Original subject: ${originalEmail.subject}

This is follow-up #${followUpNumber}. Requirements:
- Day ${followUpNumber === 1 ? '3' : followUpNumber === 2 ? '7' : '14'} follow-up
- Different angle from the original email
- Even shorter: 60-80 words max
- Add value, don't just "bump" the email
- Acknowledge they're busy
- Tone: ${inputs.tone || 'professional'}

Return ONLY valid JSON, no markdown:
{
  "subject": "Re: ${originalEmail.subject}",
  "body": "the follow-up email body",
  "dayNumber": ${followUpNumber === 1 ? 3 : followUpNumber === 2 ? 7 : 14}
}`;
};

// @route POST /api/emails/generate
const generateEmail = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    
    const COLD_EMAIL_COST = 5;
    if (user.credits < COLD_EMAIL_COST) {
      return res.status(402).json({ success: false, message: `Insufficient credits. Need ${COLD_EMAIL_COST}, have ${user.credits}.` });
    }

    const inputs = req.body;
    if (!inputs.companyName && !inputs.targetPersona) {
      return res.status(400).json({ success: false, message: 'At least company name or target persona is required.' });
    }

    const openai = getOpenAIClient();
    const prompt = buildColdEmailPrompt(inputs);
    
    let emailData;
    try {
      const completion = await openai.chat.completions.create({
        model: 'gpt-4o-mini',
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.8,
        max_tokens: 800
      });
      
      let responseText = completion.choices[0].message.content.trim();
      // Strip markdown if present
      responseText = responseText.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
      emailData = JSON.parse(responseText);
    } catch (parseError) {
      return res.status(500).json({ success: false, message: 'AI generation failed. Please try again.' });
    }

    // Deduct credits
    user.credits -= COLD_EMAIL_COST;
    await user.save();

    // Save to history
    const history = await EmailHistory.create({
      userId: user._id,
      subject: emailData.subject,
      body: emailData.body,
      emailType: 'cold_email',
      inputs
    });

    res.status(200).json({
      success: true,
      data: {
        id: history._id,
        subject: emailData.subject,
        body: emailData.body,
        creditsUsed: COLD_EMAIL_COST,
        creditsRemaining: user.credits
      }
    });
  } catch (error) {
    next(error);
  }
};

// @route POST /api/emails/follow-up
const generateFollowUp = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    
    const FOLLOWUP_COST = 3;
    if (user.credits < FOLLOWUP_COST) {
      return res.status(402).json({ success: false, message: `Insufficient credits. Need ${FOLLOWUP_COST}, have ${user.credits}.` });
    }

    const { originalEmailId, inputs, count = 3 } = req.body;
    
    let originalEmail;
    if (originalEmailId) {
      originalEmail = await EmailHistory.findById(originalEmailId);
    }
    if (!originalEmail) {
      originalEmail = { subject: inputs.subject || 'Your offer', body: '' };
    }

    const openai = getOpenAIClient();
    const followUps = [];
    
    for (let i = 1; i <= Math.min(count, 3); i++) {
      try {
        const prompt = buildFollowUpPrompt(originalEmail, inputs || originalEmail.inputs, i);
        const completion = await openai.chat.completions.create({
          model: 'gpt-4o-mini',
          messages: [{ role: 'user', content: prompt }],
          temperature: 0.8,
          max_tokens: 400
        });
        let responseText = completion.choices[0].message.content.trim();
        responseText = responseText.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
        const data = JSON.parse(responseText);
        followUps.push(data);
      } catch (e) {
        followUps.push({ subject: `Follow-up ${i}`, body: 'Generation failed for this follow-up.', dayNumber: i * 3 });
      }
    }

    // Deduct credits
    user.credits -= FOLLOWUP_COST;
    await user.save();

    // Save to history
    const history = await EmailHistory.create({
      userId: user._id,
      subject: `Follow-up Sequence - ${inputs?.companyName || 'Campaign'}`,
      body: followUps.map(f => f.body).join('\n\n---\n\n'),
      emailType: 'follow_up',
      inputs,
      followUps
    });

    res.status(200).json({
      success: true,
      data: {
        id: history._id,
        followUps,
        creditsUsed: FOLLOWUP_COST,
        creditsRemaining: user.credits
      }
    });
  } catch (error) {
    next(error);
  }
};

// @route GET /api/emails/history
const getHistory = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, search = '', type = '' } = req.query;
    const query = { userId: req.user._id };
    
    if (search) {
      query.$or = [
        { subject: { $regex: search, $options: 'i' } },
        { 'inputs.companyName': { $regex: search, $options: 'i' } }
      ];
    }
    if (type) query.emailType = type;
    
    const emails = await EmailHistory.find(query)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit));
    
    const total = await EmailHistory.countDocuments(query);
    
    res.status(200).json({
      success: true,
      data: emails,
      pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / limit) }
    });
  } catch (error) {
    next(error);
  }
};

// @route DELETE /api/emails/:id
const deleteEmail = async (req, res, next) => {
  try {
    const email = await EmailHistory.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    if (!email) {
      return res.status(404).json({ success: false, message: 'Email not found.' });
    }
    res.status(200).json({ success: true, message: 'Email deleted.' });
  } catch (error) {
    next(error);
  }
};

// @route GET /api/emails/:id
const getEmailById = async (req, res, next) => {
  try {
    const email = await EmailHistory.findOne({ _id: req.params.id, userId: req.user._id });
    if (!email) {
      return res.status(404).json({ success: false, message: 'Email not found.' });
    }
    res.status(200).json({ success: true, data: email });
  } catch (error) {
    next(error);
  }
};

module.exports = { generateEmail, generateFollowUp, getHistory, deleteEmail, getEmailById };
