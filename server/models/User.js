const mongoose = require('mongoose');

const UserSchema =  new mongoose.Schema({
    firstName : {
        type:String,
        required:true,
        trim: true
    },
    lastName : {
        type:String ,
        required : true,
        trim:true
    },
    email:{
        type:String ,
        required: true,

    },
    active:{
        type:Boolean,
        default : true,

    },
    
    password : {
        type:String,
        required:true,

    },
    accountType : {
        type: String,
        enum: ['Admin' , 'Student' , 'Instructor']
    } ,
    additionalDetails : {
        type : mongoose.Schema.Types.ObjectId,
        ref : 'Profile',
        required : true
    },
    courses : [
        {
            type:mongoose.Schema.Types.ObjectId,
            ref:'Course',
        }
    ],
    token :{
        type:String
    },
    resetPasswordExpires:{
        type:Date,
        
    },
    image: {
        type:String,
        required:true,
    },
    courseProgress:[{
        type:mongoose.Schema.Types.ObjectId,
        ref:'CourseProgress',
        required:true
    }]
});
// Remove private fields whenever a user is sent in a reply.
// The server can still read them directly, e.g. user.password in Login.
const hidePrivateFields = (doc, ret) => {
    delete ret.password;
    delete ret.token;
    delete ret.resetPasswordExpires;
    return ret;
};
UserSchema.set('toJSON', { transform: hidePrivateFields });
UserSchema.set('toObject', { transform: hidePrivateFields });

module.exports = mongoose.model('User' , UserSchema);
