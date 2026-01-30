import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import { connectDB } from './config/database.js';
import startFailureCheckJob from './jobs/failureCheck.js';
import Task from './models/Task.js';
import User from './models/User.js';
import authRoutes from './routes/auth.js';
import managerRoutes from './routes/manager.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Auth Routes
app.use('/api/auth', authRoutes);
app.use('/api/manager', managerRoutes);

// Routes for Tasks
// 1. Get All Tasks (with optional filtering)
app.get('/api/tasks', async (req, res) => {
    try {
        const { status, userId, teamId } = req.query;
        const query = {};
        if (status) query.status = status;
        if (userId) query.userId = userId;
        if (teamId) query.teamId = teamId;

        const tasks = await Task.find(query)
            .sort({ assignedDate: 1, slotStart: 1 });

        res.json(tasks);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// 2. Get Failed Tasks (Global View)
app.get('/api/tasks/failed', async (req, res) => {
    try {
        const tasks = await Task.find({ status: 'Failed' })
            .select('title assignedDate importance failureReason')
            .sort({ assignedDate: -1 });

        res.json(tasks);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// 3. Create Task
app.post('/api/tasks', async (req, res) => {
    try {
        const newTask = await Task.create(req.body);
        res.status(201).json(newTask);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
});

// 4. Update Task
app.put('/api/tasks/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const updatedTask = await Task.findByIdAndUpdate(id, req.body, {
            new: true, // Return the updated document
            runValidators: true
        });

        if (updatedTask) {
            res.json(updatedTask);
        } else {
            res.status(404).json({ message: 'Task not found' });
        }
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
});

// 5. Delete Task
app.delete('/api/tasks/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const deletedTask = await Task.findByIdAndDelete(id);

        if (deletedTask) {
            res.json({ message: 'Task deleted' });
        } else {
            res.status(404).json({ message: 'Task not found' });
        }
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// Database Connection
connectDB().then(() => {
    // Start Scheduler after DB connection
    startFailureCheckJob();
    console.log('Failure Check Scheduler Started');

    app.listen(PORT, () => {
        console.log(`Server running on port ${PORT}`);
    });
});
