import React from 'react';

const App: React.FC = () => {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-slate-50 p-8 text-center dark:bg-slate-900">
      <h1 className="text-3xl font-bold text-slate-900 dark:text-slate-50">
        Bingo Jacinto
      </h1>
      <p className="max-w-md text-slate-600 dark:text-slate-400">
        Fase 0 completada: base limpia con Vite, React, TypeScript, Tailwind y
        Vitest.
      </p>
      <p className="text-sm text-slate-500 dark:text-slate-500">
        El motor matematico y los paneles se agregan en las proximas fases.
      </p>
    </main>
  );
};

export default App;
