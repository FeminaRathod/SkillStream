const jwt = require('jsonwebtoken');

// Creates the login token and sends the same reply for every way of logging in
const sendLoginReply = (resp, userDoc) => {
    const payload = {
        email: userDoc.email,
        id: userDoc._id,
        role: userDoc.accountType
    }
    const token = jwt.sign(payload, process.env.JWT_SECRET, {
        expiresIn: '8760h'
    })

    const user = userDoc.toObject();
    user.token = token;
    user.password = undefined;

    return resp.cookie("token", token, {
        httpOnly: true,
        expires: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000)
    }).status(200).json({
        success: true,
        token,
        user,
        message: "Login Succesfull",
    })
}

module.exports = sendLoginReply;
