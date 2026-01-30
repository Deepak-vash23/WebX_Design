import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { Users, CheckCircle, AlertOctagon, Clock, Plus } from 'lucide-react';
import TaskForm from '../components/TaskForm';

export default function ManagerDashboard() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const [stats, setStats] = useState({
        totalTasks: 0,
        completedTasks: 0,
        failedTasks: 0,
        teamHours: 0
    });
    const [tasks, setTasks] = useState([]);
    const [failedTasks, setFailedTasks] = useState([]);
    const [productivity, setProductivity] = useState([]);
    const [loading, setLoading] = useState(true);
    const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
    const [teamMembers, setTeamMembers] = useState([]);
    const [selectedMember, setSelectedMember] = useState('');

    useEffect(() => {
        if (!user || user.role !== 'manager') {
            navigate('/');
            return;
        }
        fetchDashboardData();
        fetchTeamMembers();
    }, [user, navigate]);

    const fetchDashboardData = async () => {
        setLoading(true);
        try {
            const token = localStorage.getItem('token');
            const headers = { 'Authorization': `Bearer ${token}` };

            const [tasksRes, failedRes, summaryRes, productivityRes] = await Promise.all([
                fetch('http://localhost:5000/api/manager/tasks', { headers }),
                fetch('http://localhost:5000/api/manager/tasks/failed', { headers }),
                fetch('http://localhost:5000/api/manager/worklogs/summary', { headers }),
                fetch('http://localhost:5000/api/manager/productivity', { headers })
            ]);

            const tasksData = await tasksRes.json();
            const failedData = await failedRes.json();
            const summaryData = await summaryRes.json();
            const productivityData = await productivityRes.json();

            setTasks(tasksData);
            setFailedTasks(failedData);
            setProductivity(productivityData);

            // Calculate KPIs
            const completed = tasksData.filter(t => t.status === 'Completed').length;
            const failed = tasksData.filter(t => t.status === 'Failed').length;

            setStats({
                totalTasks: tasksData.length,
                completedTasks: completed,
                failedTasks: failed,
                teamHours: summaryData.teamTotal || 0
            });

        } catch (error) {
            console.error("Error fetching dashboard data", error);
        } finally {
            setLoading(false);
        }
    };

    const fetchTeamMembers = async () => {
        try {
            const token = localStorage.getItem('token');
            const res = await fetch('http://localhost:5000/api/manager/users', {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const data = await res.json();
            setTeamMembers(data);
            if (data.length > 0) setSelectedMember(data[0]._id);
        } catch (error) {
            console.error("Error fetching team members", error);
        }
    };

    const handleCreateTask = async (taskData) => {
        try {
            const token = localStorage.getItem('token');
            const payload = {
                ...taskData,
                assignedTo: selectedMember,
                assignedBy: user._id, // although backend gets it from token, explicit is fine
                // The API /api/tasks (POST) uses req.user as implicit owner usually?
                // Wait, existing POST /api/tasks doesn't use auth middleware to set userId.
                // It just takes req.body.
                // I need to update POST /api/tasks/ to handle assignment!
                userId: selectedMember // for compatibility with existing schema which uses userId as assignee
            };

            const res = await fetch('http://localhost:5000/api/tasks', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify(payload)
            });

            if (res.ok) {
                fetchDashboardData();
            }
        } catch (error) {
            console.error("Error creating task", error);
        }
    };

    if (loading) return <div className="p-8 text-center">Loading Dashboard...</div>;

    return (
        <div className="min-h-screen bg-gray-100 p-8">
            <div className="max-w-7xl mx-auto space-y-8">
                {/* Header */}
                <div className="flex justify-between items-center">
                    <h1 className="text-3xl font-bold text-gray-900">Manager Dashboard</h1>
                    <div className="flex gap-4">
                        <button
                            onClick={() => setIsTaskModalOpen(true)}
                            className="flex items-center gap-2 bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700"
                        >
                            <Plus size={20} /> Assign Task
                        </button>
                        <button onClick={logout} className="text-gray-600 hover:text-gray-900">Logout</button>
                    </div>
                </div>

                {/* KPI Cards */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                    <KPICard title="Total Assigned" value={stats.totalTasks} icon={Users} color="blue" />
                    <KPICard title="Completed" value={stats.completedTasks} icon={CheckCircle} color="green" />
                    <KPICard title="Failed / Overdue" value={stats.failedTasks} icon={AlertOctagon} color="red" />
                    <KPICard title="Team Hours" value={`${stats.teamHours}h`} icon={Clock} color="purple" />
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    {/* Main Task Table */}
                    <div className="lg:col-span-2 bg-white rounded-xl shadow-sm overflow-hidden">
                        <div className="p-6 border-b border-gray-100">
                            <h2 className="text-xl font-semibold">Team Tasks Overview</h2>
                        </div>
                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead className="bg-gray-50">
                                    <tr>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Task</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Assigned To</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Deadline</th>
                                    </tr>
                                </thead>
                                <tbody className="bg-white divide-y divide-gray-200">
                                    {tasks.map(task => (
                                        <tr key={task._id}>
                                            <td className="px-6 py-4 whitespace-nowrap font-medium">{task.title}</td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                                {task.assignedTo?.name || 'Unknown'}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <StatusBadge status={task.status} />
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                                {new Date(task.deadline || task.assignedDate).toLocaleDateString()}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    {/* Failed Tasks & Productivity */}
                    <div className="space-y-8">
                        {/* Failed Tasks Panel */}
                        <div className="bg-white rounded-xl shadow-sm p-6">
                            <h2 className="text-lg font-semibold text-red-600 mb-4 flex items-center gap-2">
                                <AlertOctagon size={20} /> Failed / Overdue
                            </h2>
                            <div className="space-y-4">
                                {failedTasks.length === 0 ? <p className="text-gray-500">No failed tasks.</p> :
                                    failedTasks.map(task => (
                                        <div key={task._id} className="p-3 bg-red-50 rounded-lg border border-red-100">
                                            <p className="font-medium text-red-900">{task.title}</p>
                                            <p className="text-sm text-red-700">
                                                {task.assignedTo?.name} • {new Date(task.assignedDate).toLocaleDateString()}
                                            </p>
                                        </div>
                                    ))
                                }
                            </div>
                        </div>

                        {/* Productivity Snapshot */}
                        <div className="bg-white rounded-xl shadow-sm p-6">
                            <h2 className="text-lg font-semibold mb-4">Productivity Snapshot</h2>
                            <div className="space-y-4">
                                {productivity.map(p => (
                                    <div key={p.userName} className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                                        <div>
                                            <p className="font-medium">{p.userName}</p>
                                            <p className="text-xs text-gray-500">{p.hoursWorked}h worked</p>
                                        </div>
                                        <div className="text-right">
                                            <span className="text-green-600 text-sm font-medium">{p.tasksCompleted} done</span>
                                            <span className="text-gray-400 mx-1">/</span>
                                            <span className="text-red-500 text-sm">{p.tasksFailed} failed</span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {isTaskModalOpen && (
                <TaskForm
                    isOpen={isTaskModalOpen}
                    onClose={() => setIsTaskModalOpen(false)}
                    onSubmit={handleCreateTask}
                >
                    <div className="mb-4">
                        <label className="block text-sm font-medium text-gray-700 mb-1">Assign To</label>
                        <select
                            className="w-full border border-gray-300 rounded-md p-2"
                            value={selectedMember}
                            onChange={(e) => setSelectedMember(e.target.value)}
                        >
                            {teamMembers.map(m => (
                                <option key={m._id} value={m._id}>{m.name} ({m.email})</option>
                            ))}
                        </select>
                    </div>
                </TaskForm>
            )}
        </div>
    );
}

function KPICard({ title, value, icon: Icon, color }) {
    const colors = {
        blue: "bg-blue-50 text-blue-600",
        green: "bg-green-50 text-green-600",
        red: "bg-red-50 text-red-600",
        purple: "bg-purple-50 text-purple-600"
    };

    return (
        <div className="bg-white p-6 rounded-xl shadow-sm flex items-center gap-4">
            <div className={`p-3 rounded-lg ${colors[color]}`}>
                <Icon size={24} />
            </div>
            <div>
                <p className="text-sm text-gray-500">{title}</p>
                <p className="text-2xl font-bold text-gray-900">{value}</p>
            </div>
        </div>
    );
}

function StatusBadge({ status }) {
    const styles = {
        'Pending': 'bg-yellow-100 text-yellow-800',
        'In Progress': 'bg-blue-100 text-blue-800',
        'Completed': 'bg-green-100 text-green-800',
        'Failed': 'bg-red-100 text-red-800'
    };
    return (
        <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${styles[status] || 'bg-gray-100 text-gray-800'}`}>
            {status}
        </span>
    );
}
