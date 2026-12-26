const mongoose = require('mongoose');

/**
 * Schema defining individual chat messages, tracking sender and chat association,
 * text content, read receipts, edit history, and deletion status.
*/


const msgSchema = new mongoose.Schema({
    sender: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    content: {
        type: String,
        trim: true,
        required: true
    },
    chat: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Chat",
        required: true
    },
    readBy: {
        type: [{
            type: mongoose.Schema.Types.ObjectId,
            ref: "User"
        }],
        default: []
    },
    isDeleted: {
        type: Boolean,
        default: false
    },
    isEdited: {
        type: Boolean,
        default: false
    },
    deleteFor: {
        type: [{
            type: mongoose.Schema.Types.ObjectId,
            ref: "User"
        }],
        default: []
    }
}, {
    timestamps: true
});

msgSchema.index({ chat: 1, isDeleted: 1, createdAt: -1 });
const Msg = mongoose.model("Message", msgSchema);

module.exports = Msg;
