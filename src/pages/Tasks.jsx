import { useState } from 'react';
import { useTasks } from '../context/TaskContext';
import TaskForm from '../components/TaskForm';
import { Plus, Filter, CheckCircle2, Circle, Trash2, Edit2, Clock, AlertTriangle, XCircle } from 'lucide-react';
import clsx from 'clsx';
import { format } from 'date-fns';

export default function Tasks() {
    const { tasks, addTask, updateTask, deleteTask, toggleTaskCompletion } = useTasks();
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingTask, setEditingTask] = useState(null);
    const [filter, setFilter] = useState({ category: 'All', importance: 'All', status: 'All' });

    const handleCreate = (data) => {
        addTask(data);
    };

    const handleUpdate = (data) => {
        if (editingTask) {
            updateTask(editingTask._id, data);
            setEditingTask(null);
        }
    };

    const openEditModal = (task) => {
        setEditingTask(task);
        setIsModalOpen(true);
    };

    const filteredTasks = tasks.filter(task => {
        if (filter.category !== 'All' && task.category !== filter.category) return false;
        if (filter.importance !== 'All' && task.importance !== filter.importance) return false;
        if (filter.status !== 'All') {
            if (filter.status === 'Completed' && task.status !== 'Completed') return false;
            if (filter.status === 'Pending' && task.status !== 'Pending') return false;
            if (filter.status === 'Failed' && task.status !== 'Failed') return false;
        }
        return true;
    });

    const getImportanceColor = (level) => {
        switch (level) {
            case 'Low': return 'bg-green-100 text-green-800 border-green-200';
            case 'Medium': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
            case 'High': return 'bg-orange-100 text-orange-800 border-orange-200';
            case 'Critical': return 'bg-red-100 text-red-800 border-red-200';
            default: return 'bg-gray-100 text-gray-800';
        }
    };

    const getCategoryColor = (cat) => {
        switch (cat) {
            case 'Study': return 'text-blue-600 bg-blue-50';
            case 'Work': return 'text-purple-600 bg-purple-50';
            case 'Household': return 'text-green-600 bg-green-50';
            case 'Personal': return 'text-pink-600 bg-pink-50';
            default: return 'text-gray-600 bg-gray-50';
        }
    };


    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Tasks</h1>
                    <p className="text-gray-500">Manage and organize your daily work</p>
                </div>
                <button
                    onClick={() => { setEditingTask(null); setIsModalOpen(true); }}
                    className="flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors shadow-sm"
                >
                    <Plus className="w-5 h-5" />
                    <span>New Task</span>
                </button>
            </div>

            {/* Filters */}
            <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex flex-wrap gap-4 items-center">
                <div className="flex items-center gap-2 text-gray-500 mr-2">
                    <Filter className="w-4 h-4" />
                    <span className="text-sm font-medium">Filters:</span>
                </div>

                <select
                    className="text-sm border-gray-300 rounded-md focus:ring-primary-500 focus:border-primary-500"
                    value={filter.category}
                    onChange={(e) => setFilter({ ...filter, category: e.target.value })}
                >
                    <option>All</option>
                    <option>Study</option>
                    <option>Work</option>
                    <option>Household</option>
                    <option>Personal</option>
                </select>

                <select
                    className="text-sm border-gray-300 rounded-md focus:ring-primary-500 focus:border-primary-500"
                    value={filter.importance}
                    onChange={(e) => setFilter({ ...filter, importance: e.target.value })}
                >
                    <option>All</option>
                    <option>Low</option>
                    <option>Medium</option>
                    <option>High</option>
                    <option>Critical</option>
                </select>

                <select
                    className="text-sm border-gray-300 rounded-md focus:ring-primary-500 focus:border-primary-500"
                    value={filter.status}
                    onChange={(e) => setFilter({ ...filter, status: e.target.value })}
                >
                    <option>All</option>
                    <option>Pending</option>
                    <option>Completed</option>
                    <option>Failed</option>
                </select>
            </div>

            {/* Task List */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredTasks.length === 0 ? (
                    <div className="col-span-full text-center py-12 text-gray-500 bg-white rounded-xl border border-dashed border-gray-300">
                        <p>No tasks found. Create one to get started!</p>
                    </div>
                ) : (
                    filteredTasks.map(task => (
                        <div key={task._id} className={clsx("group bg-white rounded-xl shadow-sm hover:shadow-md transition-all border border-gray-100 overflow-hidden flex flex-col",
                            task.status === 'Completed' && "opacity-75",
                            task.status === 'Failed' && "border-red-200 bg-red-50"
                        )}>
                            <div className="p-5 flex-1">
                                <div className="flex justify-between items-start mb-3">
                                    <span className={clsx("px-2.5 py-0.5 rounded-full text-xs font-medium border", getImportanceColor(task.importance))}>
                                        {task.importance}
                                    </span>
                                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                        <button onClick={() => openEditModal(task)} className="p-1.5 text-gray-400 hover:text-primary-600 rounded-md hover:bg-gray-100">
                                            <Edit2 className="w-4 h-4" />
                                        </button>
                                        <button onClick={() => deleteTask(task._id)} className="p-1.5 text-gray-400 hover:text-red-600 rounded-md hover:bg-gray-100">
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    </div>
                                </div>

                                <h3 className={clsx("text-lg font-semibold text-gray-900 mb-1", task.status === 'Completed' && "line-through text-gray-500", task.status === 'Failed' && "text-red-700")}>
                                    {task.title}
                                </h3>

                                <p className="text-sm text-gray-500 line-clamp-2 mb-4">
                                    {task.description}
                                </p>

                                <div className="flex items-center gap-2 mb-4">
                                    <span className={clsx("text-xs font-medium px-2 py-1 rounded-md", getCategoryColor(task.category))}>
                                        {task.category}
                                    </span>
                                    {task.estimatedTime && (
                                        <span className="flex items-center text-xs text-gray-400 gap-1 bg-gray-50 px-2 py-1 rounded-md">
                                            <Clock className="w-3 h-3" /> {task.estimatedTime}m
                                        </span>
                                    )}
                                </div>
                            </div>

                            <div className="px-5 py-3 bg-gray-50 border-t border-gray-100 flex items-center justify-between">
                                {task.deadline ? (
                                    <span className={clsx("text-xs flex items-center gap-1",
                                        new Date(task.deadline) < new Date() && task.status !== 'Completed' ? "text-red-600 font-medium" : "text-gray-500"
                                    )}>
                                        <AlertTriangle className="w-3 h-3" />
                                        {format(new Date(task.deadline), 'MMM d')}
                                    </span>
                                ) : (
                                    <span></span>
                                )}

                                <button
                                    onClick={() => toggleTaskCompletion(task._id)}
                                    disabled={task.status === 'Failed'}
                                    className={clsx("flex items-center gap-1.5 text-sm font-medium transition-colors",
                                        task.status === 'Completed' ? "text-success hover:text-emerald-600" : "text-gray-400 hover:text-gray-600",
                                        task.status === 'Failed' && "text-red-500 cursor-not-allowed opacity-75 hover:text-red-500"
                                    )}
                                >
                                    {task.status === 'Completed' ? <CheckCircle2 className="w-5 h-5" /> : task.status === 'Failed' ? <XCircle className="w-5 h-5" /> : <Circle className="w-5 h-5" />}
                                    {task.status === 'Completed' ? "Done" : task.status === 'Failed' ? "Failed" : "Mark Done"}
                                </button>
                            </div>
                        </div>
                    ))
                )}
            </div>

            <TaskForm
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                onSubmit={editingTask ? handleUpdate : handleCreate}
                initialData={editingTask}
            />
        </div>
    );
}
