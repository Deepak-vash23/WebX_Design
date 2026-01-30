import cron from 'node-cron';
import Task from '../models/Task.js';

const startFailureCheckJob = () => {
    // Run every hour
    cron.schedule('0 * * * *', async () => {
        try {
            console.log('Running Failure Check Job...');

            const now = new Date();

            // Find tasks that are past deadline and not completed/failed
            const overdueTasks = await Task.find({
                deadline: { $lt: now },
                status: { $nin: ['Completed', 'Failed'] }
            });

            if (overdueTasks.length > 0) {
                console.log(`Found ${overdueTasks.length} overdue tasks. Marking as Failed.`);

                const ids = overdueTasks.map(t => t._id);

                // Update them
                await Task.updateMany({
                    _id: { $in: ids }
                }, {
                    $set: {
                        status: 'Failed',
                        failureReason: 'Deadline missed (Auto-detected)'
                    }
                });
            }

        } catch (error) {
            console.error('Error in Failure Check Job:', error);
        }
    });
};

export default startFailureCheckJob;
