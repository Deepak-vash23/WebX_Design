import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
import User from '../models/User.js';

dotenv.config();

const router = express.Router();

// Generate JWT
const generateToken = (id) => {
    return jwt.sign({ id }, process.env.JWT_SECRET, {
        expiresIn: '30d',
    });
};

// Register new user
router.post('/register', async (req, res) => {
    try {
        const { email, password, teamId } = req.body;

        // Check if user already exists
        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.status(400).json({ message: 'User already exists with this email' });
        }

        // Hash password
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        // Create new user
        const user = await User.create({
            email,
            password: hashedPassword,
            teamId,
            role: 'member'
        });

        res.status(201).json({
            message: 'User registered successfully',
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                teamId: user.teamId,
                role: user.role,
                token: generateToken(user._id)
            }
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// Login user
router.post('/login', async (req, res) => {
    try {
        const { teamId, password } = req.body;

        // Find user by teamId
        const user = await User.findOne({ teamId });
        if (!user) {
            return res.status(401).json({ message: 'Invalid Team ID or password' });
        }

        // Check password
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(401).json({ message: 'Invalid Team ID or password' });
        }

        // Update last active date inside the JSON stats
        // In Mongoose we can just update the field
        user.stats = user.stats || {};
        user.stats.lastActiveDate = new Date();
        await user.save();

        res.json({
            message: 'Login successful',
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                stats: user.stats,
                token: generateToken(user._id)
            }
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// Get user stats
router.get('/stats/:userId', async (req, res) => {
    try {
        const user = await User.findById(req.params.userId).select('name email stats');
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        res.json(user);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

export default router;
