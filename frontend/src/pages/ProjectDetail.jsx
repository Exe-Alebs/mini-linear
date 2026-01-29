import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import api from "../services/api";

export default function ProjectDetail() {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const [tasks, setTasks] = useState([]);
  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("");
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [showMemberModal, setShowMemberModal] = useState(false);
  const [newTask, setNewTask] = useState({
    title: "",
    description: "",
    assignedToId: "",
  });
  const [memberEmail, setMemberEmail] = useState("");

  useEffect(() => {
    fetchData();
  }, [projectId, filter]);

  const fetchData = async () => {
    try {
      const [projectsData, tasksData] = await Promise.all([
        api.getProjects(),
        api.getTasks(projectId, { status: filter || null }),
      ]);
      // Handle both paginated response and direct array
      const projects = Array.isArray(projectsData)
        ? projectsData
        : projectsData?.data || [];
      const currentProject = projects.find((p) => p.id === projectId);
      setProject(currentProject);
      // Handle both array response and object with data property
      setTasks(Array.isArray(tasksData) ? tasksData : tasksData?.data || []);
      setError("");
    } catch (err) {
      setError(err.message);
      setTasks([]);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateTask = async (e) => {
    e.preventDefault();
    try {
      await api.createTask(projectId, {
        ...newTask,
        assignedToId: newTask.assignedToId || undefined,
      });
      setNewTask({ title: "", description: "", assignedToId: "" });
      setShowTaskModal(false);
      fetchData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleAddMember = async (e) => {
    e.preventDefault();
    try {
      await api.addProjectMember(projectId, memberEmail);
      setMemberEmail("");
      setShowMemberModal(false);
      fetchData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleStatusChange = async (taskId, newStatus) => {
    try {
      await api.updateTask(taskId, { status: newStatus });
      fetchData();
    } catch (err) {
      setError(err.message);
    }
  };

  const getStatusBadgeClass = (status) => {
    switch (status) {
      case "TODO":
        return "badge-todo";
      case "IN_PROGRESS":
        return "badge-in-progress";
      case "DONE":
        return "badge-done";
      default:
        return "badge-todo";
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case "TODO":
        return {
          background: "rgba(59, 130, 246, 0.1)",
          color: "#3b82f6",
          borderColor: "#3b82f6",
        };
      case "IN_PROGRESS":
        return {
          background: "rgba(245, 158, 11, 0.1)",
          color: "#f59e0b",
          borderColor: "#f59e0b",
        };
      case "DONE":
        return {
          background: "rgba(34, 197, 94, 0.1)",
          color: "#22c55e",
          borderColor: "#22c55e",
        };
      default:
        return {
          background: "rgba(59, 130, 246, 0.1)",
          color: "#3b82f6",
          borderColor: "#3b82f6",
        };
    }
  };

  if (loading) return <div className="loading">Loading project...</div>;
  if (!project) return <div className="loading">Project not found</div>;

  return (
    <div style={{ minHeight: "100vh", background: "#f9fafb" }}>
      {/* Header */}
      <header
        style={{
          borderBottom: "1px solid var(--border)",
          background: "#ffffff",
          position: "sticky",
          top: 0,
          zIndex: 10,
        }}
      >
        <div
          style={{
            maxWidth: "1400px",
            margin: "0 auto",
            padding: "16px 24px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
            <button
              onClick={() => navigate("/projects")}
              className="btn btn-ghost"
              style={{ padding: "6px 12px" }}
            >
              ← Back
            </button>
            <div
              style={{
                height: "20px",
                width: "1px",
                background: "var(--border)",
              }}
            ></div>
            <div>
              <div style={{ fontSize: "16px", fontWeight: "600" }}>
                {project.name}
              </div>
              <div style={{ fontSize: "12px", color: "var(--text-muted)" }}>
                {project.members.length} members
              </div>
            </div>
          </div>
          <div style={{ display: "flex", gap: "8px" }}>
            <button onClick={() => setShowMemberModal(true)} className="btn">
              👥 Add Member
            </button>
            <button
              onClick={() => setShowTaskModal(true)}
              className="btn btn-primary"
            >
              <span style={{ fontSize: "16px" }}>+</span> New Task
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main
        style={{ maxWidth: "1400px", margin: "0 auto", padding: "32px 24px" }}
      >
        {error && <div className="error-message">{error}</div>}

        {/* Filter Bar */}
        <div
          style={{
            display: "flex",
            gap: "8px",
            marginBottom: "24px",
            padding: "12px",
            background: "#ffffff",
            border: "1px solid var(--border)",
            borderRadius: "var(--radius-lg)",
          }}
        >
          <button
            onClick={() => setFilter("")}
            className={`btn ${!filter ? "btn-primary" : "btn-ghost"}`}
            style={{ fontSize: "13px" }}
          >
            All
          </button>
          <button
            onClick={() => setFilter("TODO")}
            className={`btn ${filter === "TODO" ? "btn-primary" : "btn-ghost"}`}
            style={{ fontSize: "13px" }}
          >
            To Do
          </button>
          <button
            onClick={() => setFilter("IN_PROGRESS")}
            className={`btn ${filter === "IN_PROGRESS" ? "btn-primary" : "btn-ghost"}`}
            style={{ fontSize: "13px" }}
          >
            In Progress
          </button>
          <button
            onClick={() => setFilter("DONE")}
            className={`btn ${filter === "DONE" ? "btn-primary" : "btn-ghost"}`}
            style={{ fontSize: "13px" }}
          >
            Done
          </button>
        </div>

        {/* Tasks List */}
        {!tasks || tasks.length === 0 ? (
          <div className="empty-state">
            <div
              style={{ fontSize: "48px", marginBottom: "16px", opacity: 0.5 }}
            >
              ✓
            </div>
            <p style={{ marginBottom: "24px", fontSize: "15px" }}>
              No tasks found. Create one to get started!
            </p>
            <button
              onClick={() => setShowTaskModal(true)}
              className="btn btn-primary"
            >
              Create Your First Task
            </button>
          </div>
        ) : (
          <div
            style={{ display: "flex", flexDirection: "column", gap: "12px" }}
          >
            {tasks.map((task) => (
              <div
                key={task.id}
                style={{
                  background: "#ffffff",
                  border: "1px solid var(--border)",
                  borderRadius: "var(--radius-lg)",
                  padding: "20px",
                  transition: "all var(--transition)",
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = "var(--border-focus)";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = "var(--border)";
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "flex-start",
                    gap: "16px",
                  }}
                >
                  <div style={{ flex: 1 }}>
                    <h3
                      style={{
                        fontSize: "16px",
                        fontWeight: "600",
                        marginBottom: "8px",
                        color: "var(--text-primary)",
                      }}
                    >
                      {task.title}
                    </h3>
                    {task.description && (
                      <p
                        style={{
                          fontSize: "14px",
                          color: "var(--text-secondary)",
                          marginBottom: "12px",
                          lineHeight: "1.6",
                        }}
                      >
                        {task.description}
                      </p>
                    )}
                    <div
                      style={{
                        display: "flex",
                        gap: "16px",
                        fontSize: "13px",
                        color: "var(--text-muted)",
                      }}
                    >
                      <span>Created by {task.createdBy.name}</span>
                      {task.assignedTo && (
                        <>
                          <span>•</span>
                          <span>Assigned to {task.assignedTo.name}</span>
                        </>
                      )}
                    </div>
                  </div>
                  <select
                    value={task.status}
                    onChange={(e) =>
                      handleStatusChange(task.id, e.target.value)
                    }
                    className="select"
                    style={{
                      minWidth: "140px",
                      fontWeight: "600",
                      ...getStatusColor(task.status),
                    }}
                  >
                    <option value="TODO">To Do</option>
                    <option value="IN_PROGRESS">In Progress</option>
                    <option value="DONE">Done</option>
                  </select>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Task Modal */}
      {showTaskModal && (
        <div className="modal-overlay" onClick={() => setShowTaskModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>Create New Task</h2>
            <form onSubmit={handleCreateTask}>
              <div className="form-group">
                <label className="label">Title</label>
                <input
                  type="text"
                  className="input"
                  placeholder="e.g., Design landing page"
                  value={newTask.title}
                  onChange={(e) =>
                    setNewTask({ ...newTask, title: e.target.value })
                  }
                  required
                  autoFocus
                />
              </div>
              <div className="form-group">
                <label className="label">Description</label>
                <textarea
                  className="input"
                  placeholder="Add more details..."
                  value={newTask.description}
                  onChange={(e) =>
                    setNewTask({ ...newTask, description: e.target.value })
                  }
                  style={{ minHeight: "100px" }}
                />
              </div>
              <div className="form-group">
                <label className="label">Assign to</label>
                <select
                  className="select"
                  value={newTask.assignedToId}
                  onChange={(e) =>
                    setNewTask({ ...newTask, assignedToId: e.target.value })
                  }
                >
                  <option value="">Unassigned</option>
                  {project.members.map((member) => (
                    <option key={member.user.id} value={member.user.id}>
                      {member.user.name} ({member.user.email})
                    </option>
                  ))}
                </select>
              </div>
              <div className="modal-actions">
                <button
                  type="button"
                  onClick={() => setShowTaskModal(false)}
                  className="btn"
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create Task
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Member Modal */}
      {showMemberModal && (
        <div
          className="modal-overlay"
          onClick={() => setShowMemberModal(false)}
        >
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>Add Project Member</h2>
            <form onSubmit={handleAddMember}>
              <div className="form-group">
                <label className="label">Email address</label>
                <input
                  type="email"
                  className="input"
                  placeholder="colleague@example.com"
                  value={memberEmail}
                  onChange={(e) => setMemberEmail(e.target.value)}
                  required
                  autoFocus
                />
              </div>
              <div className="modal-actions">
                <button
                  type="button"
                  onClick={() => setShowMemberModal(false)}
                  className="btn"
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Add Member
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
