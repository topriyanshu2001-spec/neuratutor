"use client";
import { useState, useEffect } from "react";

export default function DevicesPage() {
  const [devices, setDevices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [removing, setRemoving] = useState(null);

  async function loadDevices() {
    const res  = await fetch("/api/account/devices");
    const data = await res.json();
    setDevices(data.devices || []);
    setLoading(false);
  }

  useEffect(() => { loadDevices(); }, []);

  async function removeDevice(deviceType) {
    if (!confirm(`Remove your registered ${deviceType === "MOBILE" ? "mobile" : "laptop"}? You will need to log in again on that device.`)) return;
    setRemoving(deviceType);
    await fetch("/api/account/devices", {
      method:  "DELETE",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify({ deviceType }),
    });
    await loadDevices();
    setRemoving(null);
  }

  const deviceIcon = (type) => type === "MOBILE" ? "📱" : "💻";
  const deviceLabel = (type) => type === "MOBILE" ? "Mobile" : "Laptop / Desktop";

  return (
    <div className="max-w-xl space-y-6 fade-in">
      <div>
        <h1 className="text-2xl font-bold text-white">My Devices</h1>
        <p className="text-sm mt-1" style={{ color: "#6b7280" }}>
          You can have 1 mobile and 1 laptop registered at a time.
        </p>
      </div>

      {/* Device policy card */}
      <div className="card" style={{ borderColor: "#6366f144", background: "#6366f108" }}>
        <div className="text-sm space-y-2" style={{ color: "#a5b4fc" }}>
          <div className="flex gap-2"><span>📱</span><span>1 mobile device allowed</span></div>
          <div className="flex gap-2"><span>💻</span><span>1 laptop / desktop allowed</span></div>
          <div className="flex gap-2"><span>🔒</span><span>Each device type can only be registered once</span></div>
          <div className="flex gap-2"><span>🔄</span><span>Remove a device to switch to a new one</span></div>
        </div>
      </div>

      {/* Registered devices */}
      {loading ? (
        <div className="text-sm" style={{ color: "#6b7280" }}>Loading...</div>
      ) : devices.length === 0 ? (
        <div className="card text-center py-8" style={{ color: "#4a4a6a" }}>
          <div className="text-4xl mb-3">📲</div>
          <div>No devices registered yet.</div>
          <div className="text-sm mt-1">Devices are registered automatically when you log in.</div>
        </div>
      ) : (
        <div className="space-y-3">
          {devices.map((d) => (
            <div key={d.id} className="card flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="text-3xl">{deviceIcon(d.deviceType)}</div>
                <div>
                  <div className="font-semibold text-white">{deviceLabel(d.deviceType)}</div>
                  <div className="text-sm" style={{ color: "#9ca3af" }}>{d.deviceName}</div>
                  <div className="text-xs mt-0.5" style={{ color: "#4a4a6a" }}>
                    Last active: {new Date(d.lastActiveAt).toLocaleString("en-IN")}
                  </div>
                </div>
              </div>
              <button
                onClick={() => removeDevice(d.deviceType)}
                disabled={removing === d.deviceType}
                className="text-sm px-4 py-2 rounded-lg transition-all"
                style={{ background: "#2d050580", color: "#f87171", border: "1px solid #f8717130" }}>
                {removing === d.deviceType ? "Removing..." : "Remove"}
              </button>
            </div>
          ))}

          {/* Empty slots */}
          {["MOBILE","DESKTOP"].filter((t) => !devices.find((d) => d.deviceType === t)).map((t) => (
            <div key={t} className="card flex items-center gap-4"
              style={{ borderStyle: "dashed", borderColor: "#2d2d44", opacity: 0.5 }}>
              <div className="text-3xl">{deviceIcon(t)}</div>
              <div>
                <div className="font-medium text-white">{deviceLabel(t)}</div>
                <div className="text-sm" style={{ color: "#4a4a6a" }}>Not registered — log in on your {t === "MOBILE" ? "phone" : "laptop"} to register it</div>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="card text-sm" style={{ color: "#6b7280" }}>
        <div className="font-medium text-white mb-1">Changed your device?</div>
        Remove the old device above, then log in on your new device. If you can&apos;t access your account, contact support.
      </div>
    </div>
  );
}
