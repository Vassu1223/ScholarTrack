/**
 * ==========================================================================
 * Contact Us Controller
 * Saves student/visitor messages to MongoDB for admin review.
 * ==========================================================================
 */

const ContactMessage = require('../models/ContactMessage');
const { validateContactMessage } = require('../utils/validators');

async function submitContact(req, res, next) {
  try {
    const check = validateContactMessage(req.body);
    if (!check.valid) {
      return res.status(400).json({
        success: false,
        message: check.errors[0],
        errors: check.errors
      });
    }

    const msg = await ContactMessage.create({
      ...check.data,
      userId: req.user ? req.user._id : null
    });

    return res.status(201).json({
      success: true,
      message: 'Thank you for contacting ScholarTrack! Your message has been saved and will be reviewed by our team.',
      data: {
        id: msg._id.toString(),
        createdAt: msg.createdAt
      }
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { submitContact };
