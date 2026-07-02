import { useState, useEffect } from 'react';
import { Manual } from './types';
import { loadManuals, saveManual, deleteManual } from './utils/storage';
import ManualList from './components/ManualList';
import ManualEditor from './components/ManualEditor';

function newManual(): Manual {
  const now = new Date().toISOString();
  return {
    id: crypto.randomUUID(),
    title: '',
    category: 'PC操作',
    description: '',
    steps: [],
    createdAt: now,
    updatedAt: now,
  };
}

export default function App() {
  const [manuals, setManuals] = useState<Manual[]>([]);
  const [editing, setEditing] = useState<Manual | null>(null);

  useEffect(() => {
    setManuals(loadManuals());
  }, []);

  const handleNew = () => {
    setEditing(newManual());
  };

  const handleEdit = (manual: Manual) => {
    setEditing({ ...manual });
  };

  const handleDuplicate = (manual: Manual) => {
    const now = new Date().toISOString();
    const copy: Manual = {
      ...manual,
      id: crypto.randomUUID(),
      title: `${manual.title}（コピー）`,
      steps: manual.steps.map((s) => ({ ...s, id: crypto.randomUUID() })),
      createdAt: now,
      updatedAt: now,
    };
    saveManual(copy);
    setManuals(loadManuals());
  };

  const handleDelete = (id: string) => {
    deleteManual(id);
    setManuals(loadManuals());
  };

  const handleSave = () => {
    if (!editing) return;
    saveManual(editing);
    setManuals(loadManuals());
    setEditing(null);
  };

  const handleBack = () => {
    if (
      editing &&
      editing.steps.length > 0 &&
      !confirm('保存せずに戻りますか？変更が失われます。')
    ) {
      return;
    }
    setEditing(null);
  };

  if (editing) {
    return (
      <ManualEditor
        manual={editing}
        onChange={setEditing}
        onSave={handleSave}
        onBack={handleBack}
      />
    );
  }

  return (
    <ManualList
      manuals={manuals}
      onNew={handleNew}
      onEdit={handleEdit}
      onDelete={handleDelete}
      onDuplicate={handleDuplicate}
      onImported={() => setManuals(loadManuals())}
    />
  );
}
