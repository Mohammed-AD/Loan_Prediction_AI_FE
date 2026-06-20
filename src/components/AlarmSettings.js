import React from "react";

function AlarmSettings({ settings, soundList, onChange, onPreview }) {
  return (
    <div style={{ border: "1px solid #ccc", padding: 16, marginBottom: 24 }}>
      <h3>Alarm Settings</h3>
      <div>
        <label>Alarm Sound:</label>
        <select
          value={settings.sound}
          onChange={e => onChange({ ...settings, sound: e.target.value })}
        >
          {soundList.map(s => (
            <option key={s.file} value={s.file}>
              {s.name}
            </option>
          ))}
        </select>
        <button onClick={onPreview} style={{ marginLeft: 12 }}>
          Preview
        </button>
      </div>
      <div style={{ marginTop: 16 }}>
        <label>Volume:</label>
        <input
          type="range"
          min="0"
          max="1"
          step="0.01"
          value={settings.volume}
          onChange={e => onChange({ ...settings, volume: Number(e.target.value) })}
          style={{ width: 160, marginLeft: 8 }}
        />
        <span style={{ marginLeft: 8 }}>{Math.round(settings.volume * 100)}%</span>
      </div>
    </div>
  );
}

export default AlarmSettings;