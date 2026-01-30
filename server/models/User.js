import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
    name: {
        type: String,
        default: 'Team Member'
    },
    email: {
        type: String,
        required: true,
        unique: true,
        match: [
            /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/,
            'Please add a valid email'
        ]
    },
    teamId: {
        type: String,
        required: true,
        unique: true
    },
    password: {
        type: String,
        required: true
    },
    role: {
        type: String,
        enum: ['manager', 'member'],
        default: 'member',
        required: true
    },
    stats: {
        totalTasksCreated: { type: Number, default: 0 },
        totalTasksCompleted: { type: Number, default: 0 },
        totalTasksFailed: { type: Number, default: 0 },
        currentStreak: { type: Number, default: 0 },
        longestStreak: { type: Number, default: 0 },
        lastActiveDate: { type: Date, default: null }
    }
}, {
    timestamps: true
});

const User = mongoose.model('User', userSchema);
export default User;
