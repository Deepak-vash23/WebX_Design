import express from 'express';
import { protect, authorize } from '../middleware/auth.js';
import Task from '../models/Task.js';
import WorkLog from '../models/WorkLog.js';
import User from '../models/User.js';
import mongoose from 'mongoose';

const router = express.Router();

// 1. Get All Tasks Assigned by Manager
router.get('/tasks', protect, authorize('manager'), async (req, res) => {
    try {
        const tasks = await Task.find({ assignedBy: req.user.id })
            .populate('assignedTo', 'name email')
            .sort({ assignedDate: 1 });

        res.json(tasks);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// 2. Get Failed / Overdue Tasks
router.get('/tasks/failed', protect, authorize('manager'), async (req, res) => {
    try {
        const tasks = await Task.find({
            assignedBy: req.user.id,
            status: 'Failed'
        })
            .populate('assignedTo', 'name email')
            .sort({ assignedDate: -1 });

        res.json(tasks);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// 3. Get Work Hours Summary
router.get('/worklogs/summary', protect, authorize('manager'), async (req, res) => {
    try {
        // Find all tasks assigned by this manager
        const tasks = await Task.find({ assignedBy: req.user.id }).select('_id');
        const taskIds = tasks.map(t => t._id);

        if (taskIds.length === 0) {
            return res.json({ teamTotal: 0, memberBreakdown: [] });
        }

        // Aggregate WorkLogs for these tasks
        const results = await WorkLog.aggregate([
            { $match: { taskId: { $in: taskIds } } },
            {
                $group: {
                    _id: '$userId',
                    totalHours: { $sum: '$hoursWorked' }
                }
            },
            {
                $lookup: {
                    from: 'users',
                    localField: '_id',
                    foreignField: '_id',
                    as: 'user'
                }
            },
            { $unwind: '$user' },
            {
                $project: {
                    userName: '$user.name',
                    userId: '$_id',
                    totalHours: 1
                }
            }
        ]);

        const totalTeamHours = results.reduce((acc, curr) => acc + (curr.totalHours || 0), 0);

        res.json({
            teamTotal: totalTeamHours,
            memberBreakdown: results.map(r => ({
                userName: r.userName,
                totalHours: r.totalHours || 0
            }))
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// 4. Productivity Summary API
router.get('/productivity', protect, authorize('manager'), async (req, res) => {
    try {
        const managerId = new mongoose.Types.ObjectId(req.user.id);

        // Aggregate Task Stats
        const taskStats = await Task.aggregate([
            { $match: { assignedBy: managerId } },
            {
                $group: {
                    _id: '$assignedTo',
                    tasksCompleted: { $sum: { $cond: [{ $eq: ['$status', 'Completed'] }, 1, 0] } },
                    tasksFailed: { $sum: { $cond: [{ $eq: ['$status', 'Failed'] }, 1, 0] } },
                    totalTasks: { $sum: 1 }
                }
            }
        ]);

        // Aggregate WorkLog Stats (Hours Worked) for tasks assigned by this manager
        // Need to filter WorkLogs where taskId is in tasks assigned by manager
        // A bit complex in one go, let's get task IDs first?
        // Or generic approach: Group WorkLog by userId, but ONLY for tasks assigned by manager.

        const tasks = await Task.find({ assignedBy: managerId }).select('_id');
        const taskIds = tasks.map(t => t._id);

        let workStats = [];
        if (taskIds.length > 0) {
            workStats = await WorkLog.aggregate([
                { $match: { taskId: { $in: taskIds } } },
                {
                    $group: {
                        _id: '$userId',
                        hoursWorked: { $sum: '$hoursWorked' }
                    }
                }
            ]);
        }

        // Merge results and populate user details
        // Get all members to ensure we show everyone? Or just those with tasks?
        // Original code used LEFT JOIN on Users, so it showed users even if no tasks?
        // Let's stick to users who have tasks for now to match aggregation results, 
        // or fetch all members and map.

        // Let's fetch the unique user IDs from both aggregations
        const userIds = new Set([
            ...taskStats.map(s => s._id.toString()),
            ...workStats.map(s => s._id.toString())
        ]);

        const finalResults = [];

        for (const userId of userIds) {
            const user = await User.findById(userId).select('name');
            if (!user) continue;

            const tStat = taskStats.find(s => s._id.toString() === userId);
            const wStat = workStats.find(s => s._id.toString() === userId);

            finalResults.push({
                userName: user.name,
                userId: user._id, // or id to match old API
                tasksCompleted: tStat ? tStat.tasksCompleted : 0,
                tasksFailed: tStat ? tStat.tasksFailed : 0,
                totalTasks: tStat ? tStat.totalTasks : 0,
                hoursWorked: wStat ? wStat.hoursWorked : 0
            });
        }

        res.json(finalResults);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// 5. Get All Team Members (for task assignment)
router.get('/users', protect, authorize('manager'), async (req, res) => {
    try {
        const users = await User.find({ role: 'member' })
            .select('name email');

        // Map _id to id for frontend compatibility if needed
        const mappedUsers = users.map(u => ({
            id: u._id,
            _id: u._id,
            name: u.name,
            email: u.email
        }));

        res.json(mappedUsers);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

export default router;
