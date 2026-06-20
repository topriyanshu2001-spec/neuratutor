"use client";
import { useState, useEffect } from "react";

export default function DevicesPage() {
  const [devices,  setDevices]  = useState([]);
  const [loading,  setLoading]  = useState(true);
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
      method:"DELETE", headers:{"Content-Type":"application/json"},
      body: JSON.stringify({ deviceType }),
    });
    await loadDevices();
    setRemoving(null);
  }

  const deviceIcon  = (type) => type === "MOBILE" ? "📱" : "💻";
  const deviceLabel = (type) => type === "MOBILE" ? "Mobile" : "Laptop / Desktop";

  return (
    <div className="max-w-xl space-y-5">
      <style>{`@media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}`}</style>

      <div>
        <h1 className="font-black tracking-tight" style={{ fontSize:"clamp(1.4rem,3vw,2rem)", color:"#e8e8f0" }}>My Devices</h1>
        <p className="text-sm mt-1" style={{ color:"#7a7a95" }}>1 mobile + 1 laptop registered at a time</p>
      </div>

      {/* Policy card */}
      <div className="rounded-2xl p-5" style={{ background:"#6366f10e", border:"1px solid #6366f133" }}>
        <div className="text-xs font-semibold uppercase tracking-widest mb-3" style={{ color:"#6366f1" }}>Device Policy</div>
        <div className="space-y-2 text-sm" style={{ color:"#a5b4fc" }}>
          {[["📱","1 mobile device allowed"],["💻","1 laptop / desktop allowed"],["🔒","Each device type can only be registered once"],["🔄","Remove a device to switch to a new one"]].map(([icon,text]) => (
            <div key={text} className="flex gap-2.5 items-center">
              <span>{icon}</span><span>{text}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Device list */}
      {loading ? (
        <div className="text-sm" style={{ color:"#7a7a95" }}>Loading…</div>
      ) : devices.length === 0 ? (
        <div className="rounded-2xl py-12 text-center" style={{ background:"#101017", border:"1px solid #1d1d2c" }}>
          <div className="text-4xl mb-3">📲</div>
          <div className="font-semibold" style={{ color:"#e8e8f0" }}>No devices registered yet</div>
          <div className="text-sm mt-1" style={{ color:"#7a7a95" }}>Devices are registered automatically when you log in</div>
        </div>
      ) : (
        <div className="space-y-3">
          {/* Active devices */}
          {devices.map((d) => (
            <div key={d.id} className="rounded-2xl p-4 flex items-center justify-between gap-4"
              style={{ background:"#101017", border:"1px solid #1d1d2c" }}>
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl flex-shrink-0"
                  style={{ background:"#6366f112", border:"1px solid #6366f130" }}>
                  {deviceIcon(d.deviceType)}
                </div>
                <div>
                  <div className="font-semibold text-sm" style={{ color:"#e8e8f0" }}>{deviceLabel(d.deviceType)}</div>
                  <div className="text-sm mt-0.5" style={{ color:"#9a9ab5" }}>{d.deviceName}</div>
                  <div className="text-xs mt-0.5" style={{ color:"#3a3a5a" }}>
                    Last active: {new Date(d.lastActiveAt).toLocaleString("en-IN")}
                  </div>
                </div>
              </div>
              <button onClick={() => removeDevice(d.deviceType)} disabled={removing === d.deviceType}
                className="flex-shrink-0 px-4 py-2 rounded-xl text-sm font-semibold transition-all"
                style={{ background:"#f8717110", color:"#f87171", border:"1px solid #f8717130", opacity:removing===d.deviceType?0.6:1 }}>
                {removing === d.deviceType ? "Removing…" : "Remove"}
              </button>
            </div>
          ))}

          {/* Empty slots */}
          {["MOBILE","DESKTOP"].filter((t) => !devices.find((d) => d.deviceType===t)).map((t) => (
            <div key={t} className="rounded-2xl p-4 flex items-center gap-4"
              style={{ background:"#101017", border:"1.5px dashed #1d1d2c", opacity:0.5 }}>
              <div className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl flex-shrink-0"
                style={{ background:"#0a0a0f", border:"1px solid #1d1d2c" }}>
                {deviceIcon(t)}
              </div>
              <div>
                <div className="font-medium text-sm" style={{ color:"#e8e8f0" }}>{deviceLabel(t)}</div>
                <div className="text-xs mt-0.5" style={{ color:"#7a7a95" }}>
                  Not registered — log in on your {t==="MOBILE"?"phone":"laptop"} to register it
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Help card */}
      <div className="rounded-2xl p-5" style={{ background:"#101017", border:"1px solid #1d1d2c" }}>
        <div className="text-sm font-semibold mb-1" style={{ color:"#e8e8f0" }}>Changed your device?</div>
        <div className="text-sm" style={{ color:"#7a7a95" }}>
          Remove the old device above, then log in on your new device. If you can&apos;t access your account, contact support.
        </div>
      </div>
    </div>
  );
}
