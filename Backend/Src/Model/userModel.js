const mongoose = require('mongoose');
const bcrypt = require('bcrypt');



/**
 * Schema defining user identity, authentication credentials, profile details,
 * and real-time presence indicators (online status and activity timestamps).
 */

const UserSchema = new mongoose.Schema({
    username: {
        type: String,
        required: true,
        trim: true
    },
    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true
    },
    password: {
        type: String,
        required: true,
        select: false
    },
    refreshToken: {
        type: String
    },
    pic: {
        type: String,
        default: "https://icon-library.com/images/anonymous-avatar-icon/anonymous-avatar-icon-25.jpg",
    },
    isOnline: {                      
        type: Boolean,
        default: false,
    },
    lastSeen: {                     
        type: Date,
        default: Date.now,
    },
}, {
    timestamps: true
});


UserSchema.methods.matchPassword = async function (enteredPassword) {
    return await bcrypt.compare(enteredPassword, this.password);
};

UserSchema.pre("save", async function () {
    if (!this.isModified("password")) return;

    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
});


const User = mongoose.model("User", UserSchema);
module.exports = User;
