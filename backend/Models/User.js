const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const UserSchema = new Schema({
    name: {
        type: String,
        required: true,
    },
    email: {
        type: String,
        required: true,
        unique: true
    },
    password: {
        type: String,
        required: true,
    },
    refCode: { type: String, default: "" },
     affCode: { type: String, unique: true, sparse: true },
            upiId: { type: String },

            mockTests: [Number],
mockPayments: [{ paymentId: String, item: String, amount: Number, paidAt: Date }],

            profile: {
    year: String,
    batch: String,
    branch: String,
    college: String,
    phone: String,
    city: String,
    interests: String
},

            activity: {
    tcs: { type: Number, default: 0 },
    practice: { type: Number, default: 0 },
    jobs: { type: Number, default: 0 },
    lastSeen: Date
},

    downloadedNotes: [
        {
            title: String,
            category: String,
            downloadedAt: {
                type: Date,
                default: Date.now
            }
        }
    ],
    purchasedCourses: [
        {
            title: String,
            amount: { type: Number, default: 0 },
            ref: { type: String, default: "" },
            
            paymentId: { type: String },
            purchasedAt: {
                type: Date,
                default: Date.now
            }
        }
    ],

    // ✅ Purana field — safe hai, kuch change nahi kiya
    dsaChallenge: {
        enrolled: { type: Boolean, default: false },
        startDate: { type: Date, default: null },
        language: { type: String, default: "java" }
    },

    // ✅ Naya field — progress track karne ke liye
    challenge: {
        enrolled: { type: Boolean, default: false },
        enrolledAt: { type: Date, default: null },
        language: { type: String, default: "java" },
        unlockedDays: { type: Number, default: 0 },
        completedDays: [{ type: Number }],
        lastCompletedAt: { type: Date, default: null }
    },

    tcsPrep: {
        points: { type: Number, default: 0 },
        codingSolved: [{ type: Schema.Types.ObjectId, ref: "CodingQuestion" }],
        aptitudeSolved: [{ type: Schema.Types.ObjectId, ref: "AptitudeQuestion" }],
        csHrSolved: [{ type: Schema.Types.ObjectId, ref: "CsHrQuestion" }],
        codingPoints: { type: Number, default: 0 },
        aptitudePoints: { type: Number, default: 0 },
        csHrPoints: { type: Number, default: 0 },
        nameConfirmed: { type: Boolean, default: false }
    }



});

const UserModel = mongoose.model('users', UserSchema);
module.exports = UserModel;