"use client";
import { useState, useEffect } from "react";

export default function AdminStudentsPage() {
  const [students, setStudents] = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [search,   setSearch]   = useState("");
  const [resetting, setResetting] = useState(null);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    fetch("/api/admin/students")
      .then((r) => r.json())
      .then((d) => { setStudents(d.students || []); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  async function resetDevices(userId, deviceType = null) {
    setResetting(userId + (deviceType || "all"));
    await fetch("/api/admin/device-reset", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, deviceType }),
    });
    setResetting(null);
    setMsg(`Devices cleared for student.`);
    setTimeout(() => setMsg(""), 3000);
  }

  const filtered = students.filter((s) =>
    s.name?.toLowerCase().includes(search.toLowerCase()) ||
    s.email?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6 fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Students</h1>
          <p className="text-sm mt-1" style={{ color:"#6b7280" }}>{students.length} registered</p>
        </div>
        {msg && <div className="text-sm px-4 py-2 rounded-lg" style={{ background:"#05291680", color:"#4ade80" }}>✓ {msg}</div>}
      </div>

      <input className="input max-w-sm" placeholder="Search by name or email..."
        value={search} onChange={(e) => setSearch(e.target.value)} />

      <div className="card p-0 overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr style={{ borderBottom:"1px solid #2d2d44", background:"#13131f" }}>
              {["Name","Email","Joined","Status","Devices"].map((h) => (
                <th key={h} className="text-left px-4 py-3 font-semibold" style={{ color:"#6b7280" }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={5} className="px-5 py-8 text-center" style={{ color:"#4a4a6a" }}>Loading...</td></tr>
            ) : filtered.length === 0 ? (
              <tr><td colSpan={5} className="px-5 py-8 text-center" style={{ color:"#4a4a6a" }}>No students found</td></tr>
            ) : filtered.map((s) => (
              <tr key={s.id} style={{ borderBottom:"1px solid #1a1a2e" }}>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0"
                      style={{ background:"#6366f1" }}>{s.name?.[0]?.toUpperCase()||"?"}</div>
                    <span className="font-medium text-white">{s.name||"—"}</span>
                  </div>
                </td>
                <td className="px-4 py-3" style={{ color:"#9ca3af" }}>{s.email}</td>
                <td className="px-4 py-3" style={{ color:"#6b7280" }}>{new Date(s.createdAt).toLocaleDateString("en-IN")}</td>
                <td className="px-4 py-3">
                  <span className="badge" style={{ background:s.isActive?"#05291680":"#2d050580", color:s.isActive?"#4ade80":"#f87171" }}>
                    {s.isActive?"Active":"Inactive"}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <div className="flex gap-1.5">
                    <button onClick={() => resetDevices(s.id, "MOBILE")}
                      disabled={resetting === s.id + "MOBILE"}
                      className="text-xs px-2 py-1 rounded"
                      style={{ background:"#1a1a2e", color:"#a5b4fc", border:"1px solid #2d2d44" }}>
                      📱 Reset
                    </button>
                    <button onClick={() => resetDevices(s.id, "DESKTOP")}
                      disabled={resetting === s.id + "DESKTOP"}
                      className="text-xs px-2 py-1 rounded"
                      style={{ background:"#1a1a2e", color:"#a5b4fc", border:"1px solid #2d2d44" }}>
                      💻 Reset
                    </button>
                    <button onClick={() => resetDevices(s.id, null)}
                      disabled={resetting === s.id + "all"}
                      className="text-xs px-2 py-1 rounded"
                      style={{ background:"#2d050580", color:"#f87171", border:"1px solid #f8717130" }}>
                      Reset All
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
