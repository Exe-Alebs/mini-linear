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
      const currentProject = projectsData.find((p) => p.id === projectId);
      setProject(currentProject);
      setTasks(tasksData?.data || []);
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

  if (loading) return <div style={{ padding: "20px" }}>Loading...</div>;
  if (!project) return <div style={{ padding: "20px" }}>Project not found</div>;

  return (
    <div style={{ padding: "20px", maxWidth: "1200px", margin: "0 auto" }}>
      <button
        onClick={() => navigate("/projects")}
        style={{ marginBottom: "20px", padding: "8px" }}
      >
        ← Back to Projects
      </button>

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          marginBottom: "20px",
        }}
      >
        <div>
          <h1>{project.name}</h1>
          <p>{project.members.length} members</p>
        </div>
        <div>
          <button
            onClick={() => setShowMemberModal(true)}
            style={{ marginRight: "10px", padding: "10px" }}
          >
            Add Member
          </button>
          <button
            onClick={() => setShowTaskModal(true)}
            style={{ padding: "10px" }}
          >
            New Task
          </button>
        </div>
      </div>

      {error && (
        <div style={{ color: "red", marginBottom: "10px" }}>{error}</div>
      )}

      <div style={{ marginBottom: "20px" }}>
        <label>Filter by status: </label>
        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          style={{ padding: "8px" }}
        >
          <option value="">All</option>
          <option value="TODO">TODO</option>
          <option value="IN_PROGRESS">IN PROGRESS</option>
          <option value="DONE">DONE</option>
        </select>
      </div>

      {!tasks || tasks.length === 0 ? (
        <p>No tasks found. Create one to get started!</p>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
          {tasks.map((task) => (
            <div
              key={task.id}
              style={{
                border: "1px solid #ddd",
                padding: "15px",
                borderRadius: "8px",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <div>
                  <h3>{task.title}</h3>
                  {task.description && <p>{task.description}</p>}
                  <p style={{ fontSize: "14px", color: "#666" }}>
                    Created by: {task.createdBy.name}
                    {task.assignedTo &&
                      ` • Assigned to: ${task.assignedTo.name}`}
                  </p>
                </div>
                <div>
                  <select
                    value={task.status}
                    onChange={(e) =>
                      handleStatusChange(task.id, e.target.value)
                    }
                    style={{ padding: "8px" }}
                  >
                    <option value="TODO">TODO</option>
                    <option value="IN_PROGRESS">IN PROGRESS</option>
                    <option value="DONE">DONE</option>
                  </select>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {showTaskModal && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: "rgba(0,0,0,0.5)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <div
            style={{
              backgroundColor: "white",
              padding: "30px",
              borderRadius: "8px",
              width: "500px",
            }}
          >
            <h2>Create New Task</h2>
            <form onSubmit={handleCreateTask}>
              <div style={{ marginBottom: "15px" }}>
                <label>Title:</label>
                <input
                  type="text"
                  value={newTask.title}
                  onChange={(e) =>
                    setNewTask({ ...newTask, title: e.target.value })
                  }
                  required
                  style={{ width: "100%", padding: "8px", marginTop: "5px" }}
                />
              </div>
              <div style={{ marginBottom: "15px" }}>
                <label>Description:</label>
                <textarea
                  value={newTask.description}
                  onChange={(e) =>
                    setNewTask({ ...newTask, description: e.target.value })
                  }
                  style={{
                    width: "100%",
                    padding: "8px",
                    marginTop: "5px",
                    minHeight: "100px",
                  }}
                />
              </div>
              <div style={{ marginBottom: "15px" }}>
                <label>Assign to:</label>
                <select
                  value={newTask.assignedToId}
                  onChange={(e) =>
                    setNewTask({ ...newTask, assignedToId: e.target.value })
                  }
                  style={{ width: "100%", padding: "8px", marginTop: "5px" }}
                >
                  <option value="">Unassigned</option>
                  {project.members.map((member) => (
                    <option key={member.user.id} value={member.user.id}>
                      {member.user.name} ({member.user.email})
                    </option>
                  ))}
                </select>
              </div>
              <div style={{ display: "flex", gap: "10px" }}>
                <button type="submit" style={{ flex: 1, padding: "10px" }}>
                  Create
                </button>
                <button
                  type="button"
                  onClick={() => setShowTaskModal(false)}
                  style={{ flex: 1, padding: "10px" }}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showMemberModal && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: "rgba(0,0,0,0.5)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <div
            style={{
              backgroundColor: "white",
              padding: "30px",
              borderRadius: "8px",
              width: "400px",
            }}
          >
            <h2>Add Project Member</h2>
            <form onSubmit={handleAddMember}>
              <input
                type="email"
                placeholder="Member email"
                value={memberEmail}
                onChange={(e) => setMemberEmail(e.target.value)}
                required
                style={{ width: "100%", padding: "10px", marginBottom: "15px" }}
              />
              <div style={{ display: "flex", gap: "10px" }}>
                <button type="submit" style={{ flex: 1, padding: "10px" }}>
                  Add
                </button>
                <button
                  type="button"
                  onClick={() => setShowMemberModal(false)}
                  style={{ flex: 1, padding: "10px" }}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
