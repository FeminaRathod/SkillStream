const crypto = require('crypto');
const bcrypt = require('bcrypt');
const { OAuth2Client } = require('google-auth-library');
const User = require('../models/User');
const Profile = require('../models/Profile');
const sendLoginReply = require('../utils/sendLoginReply');

const googleClient = new OAuth2Client();

// Google only guarantees who owns an address when it runs that mailbox:
// Gmail, or a school/company account on Google Workspace ("hd" is set)
const googleOwnsEmail = ({ email, hd }) => Boolean(hd) || email.toLowerCase().endsWith('@gmail.com');

const createGoogleUser = async (googleUser) => {
    const { sub, email, given_name, family_name, name, picture } = googleUser;
    const firstName = given_name || name || email.split('@')[0];
    const lastName = family_name || '';

    // The account needs a password, so store a random one nobody knows.
    // The user can still set their own with "Forgot Password".
    const password = await bcrypt.hash(crypto.randomBytes(32).toString('hex'), 10);

    const profile = await Profile.create({
        gender: null,
        dateOfBirth: null,
        about: null,
        contact: null,
        linkedinProfile: null,
    });

    try {
        return await User.create({
            firstName,
            lastName,
            email,
            password,
            googleId: sub,
            accountType: 'Student',
            additionalDetails: profile._id,
            image: picture || `https://api.dicebear.com/5.x/initials/svg?seed=${encodeURIComponent(`${firstName} ${lastName}`.trim())}`,
        });
    } catch (e) {
        await Profile.findByIdAndDelete(profile._id);
        // A second click at the same moment already created this account
        if (e.code === 11000) return User.findOne({ googleId: sub });
        throw e;
    }
}

const GoogleLogin = async (req, resp) => {
    try {
        const clientId = process.env.GOOGLE_CLIENT_ID;
        if (!clientId) {
            return resp.status(503).json({
                success: false,
                message: 'Google sign-in is not set up yet. Please use your email and password.'
            })
        }

        const { credential } = req.body || {};
        if (!credential || typeof credential !== 'string') {
            return resp.status(400).json({
                success: false,
                message: 'Google sign-in details are missing'
            })
        }

        // Checks that Google signed this token, that it is for our website and has not expired
        let googleUser;
        try {
            const ticket = await googleClient.verifyIdToken({ idToken: credential, audience: clientId });
            googleUser = ticket.getPayload();
        } catch (e) {
            // The text after ":" can contain the token itself, so leave it out of the logs
            console.log('google token rejected:', e.message.split(':')[0].slice(0, 60));
            return resp.status(401).json({
                success: false,
                message: 'Google sign-in failed. Please try again.'
            })
        }

        if (!googleUser?.sub || !googleUser.email || !googleUser.email_verified) {
            return resp.status(401).json({
                success: false,
                message: 'Your Google email is not verified'
            })
        }

        let user = await User.findOne({ googleId: googleUser.sub });

        if (!user) {
            // Emails were saved as typed at sign-up, so ignore capital letters here
            const sameEmail = await User.findOne({ email: googleUser.email }).collation({ locale: 'en', strength: 2 });

            if (!sameEmail) {
                user = await createGoogleUser(googleUser);
            } else if (sameEmail.googleId || !googleOwnsEmail(googleUser)) {
                return resp.status(409).json({
                    success: false,
                    message: 'An account with this email already exists. Please log in with your password.'
                })
            } else {
                // First Google sign-in for an existing account: link it and keep its role and courses
                sameEmail.googleId = googleUser.sub;
                user = await sameEmail.save();
            }
        }

        await user.populate('additionalDetails');
        return sendLoginReply(resp, user);
    } catch (e) {
        console.log('error occured in google login:', e.message);
        return resp.status(500).json({
            success: false,
            message: 'Something went wrong while signing in with Google'
        })
    }
}

module.exports = { GoogleLogin };
