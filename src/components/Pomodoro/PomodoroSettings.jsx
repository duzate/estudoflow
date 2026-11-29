import React, { useState } from 'react';
import Modal from '../Modal.jsx';
import { Volume2, VolumeX, RotateCcw, Download, Upload, Trash2 } from 'lucide-react';
import { StorageService } from '../../services/storage.js';

export default function PomodoroSettings({ isOpen, onClose, settings, onSaveSettings, onDataReset }) {
  const [formData, setFormData] = useState({ ...settings });

  const handleChange = (field, val) => {
    setFormData((prev) => ({ ...prev, [field]: val }));
  };

  const handleSave = (e) => {
    e.preventDefault();
    onSaveSettings(formData);
    onClose();
  };

  const handleExport = () => {
    StorageService.exportAllData();
  };

  const handleImport = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const ok = StorageService.importAllData(event.target.result);
      if (ok) {
        alert('Dados restaurados com sucesso! A página será atualizada.');
        window.location.reload();
      } else {
        alert('Erro ao importar arquivo. Verifique se o JSON é válido.');
      }
    };
    reader.readAsText(file);
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Configurações & Backup">
      <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
        <div>
          <h3 style={{ fontSize: '0.95rem', fontWeight: 600, marginBottom: '12px', color: 'var(--primary)' }}>
            Durações do Pomodoro (Minutos)
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                Foco
              </label>
              <input
                type="number"
                min="1"
                max="120"
                value={formData.pomodoroMinutes}
                onChange={(e) => handleChange('pomodoroMinutes', Number(e.target.value))}
                className="input-field"
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                Pausa Curta
              </label>
              <input
                type="number"
                min="1"
                max="30"
                value={formData.shortBreakMinutes}
                onChange={(e) => handleChange('shortBreakMinutes', Number(e.target.value))}
                className="input-field"
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                Pausa Longa
              </label>
              <input
                type="number"
                min="1"
                max="60"
                value={formData.longBreakMinutes}
                onChange={(e) => handleChange('longBreakMinutes', Number(e.target.value))}
                className="input-field"
              />
            </div>
          </div>
        </div>

        <div>
          <h3 style={{ fontSize: '0.95rem', fontWeight: 600, marginBottom: '12px', color: 'var(--primary)' }}>
            Metas & Sons
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', alignItems: 'center' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                Meta Diária (Minutos)
              </label>
              <input
                type="number"
                min="15"
                max="900"
                step="15"
                value={formData.dailyGoalMinutes}
                onChange={(e) => handleChange('dailyGoalMinutes', Number(e.target.value))}
                className="input-field"
              />
            </div>
            <div style={{ paddingTop: '18px' }}>
              <button
                type="button"
                onClick={() => handleChange('soundEnabled', !formData.soundEnabled)}
                className={`btn ${formData.soundEnabled ? 'btn-success' : 'btn-secondary'}`}
                style={{ width: '100%' }}
              >
                {formData.soundEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
                <span>{formData.soundEnabled ? 'Sons Ativados' : 'Sons Mudos'}</span>
              </button>
            </div>
          </div>
        </div>

        <hr style={{ border: 'none', borderTop: '1px solid var(--border-subtle)' }} />

        {/* Data backup section */}
        <div>
          <h3 style={{ fontSize: '0.95rem', fontWeight: 600, marginBottom: '12px', color: 'var(--primary)' }}>
            Gerenciamento de Dados
          </h3>
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <button type="button" onClick={handleExport} className="btn btn-secondary" style={{ flex: 1 }}>
              <Download size={16} />
              <span>Exportar Backup JSON</span>
            </button>
            <label className="btn btn-secondary" style={{ flex: 1, cursor: 'pointer' }}>
              <Upload size={16} />
              <span>Importar Backup</span>
              <input type="file" accept=".json" onChange={handleImport} style={{ display: 'none' }} />
            </label>
            <button
              type="button"
              onClick={() => {
                if (window.confirm('Tem certeza que deseja restaurar os dados demonstrativos originais?')) {
                  onDataReset();
                  onClose();
                }
              }}
              className="btn btn-danger"
              style={{ width: '100%', marginTop: '6px' }}
            >
              <RotateCcw size={16} />
              <span>Restaurar Dados Demonstrativos</span>
            </button>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '10px' }}>
          <button type="button" onClick={onClose} className="btn btn-ghost">
            Cancelar
          </button>
          <button type="submit" className="btn btn-primary">
            Salvar Alterações
          </button>
        </div>
      </form>
    </Modal>
  );
}
