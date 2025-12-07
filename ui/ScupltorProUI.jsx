import React, { useState, useEffect } from 'react';
import { Film, Mic, Play, FolderOpen, Plus, Check, Loader, Upload, Scissors, Users, Brain, Video, Package, AlertCircle, RefreshCw } from 'lucide-react';

const API_URL = 'http://localhost:5000/api';

const SculptorProUI = () => {
  const [currentView, setCurrentView] = useState('projects');
  const [projects, setProjects] = useState([]);
  const [selectedProject, setSelectedProject] = useState(null);
  const [showNewProject, setShowNewProject] = useState(false);
  const [newProjectName, setNewProjectName] = useState('');
  const [videoFile, setVideoFile] = useState(null);
  const [audioFile, setAudioFile] = useState(null);
  const [moduleStatuses, setModuleStatuses] = useState({});
  const [moduleLogs, setModuleLogs] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const modules = [
    { id: 'video_indexer', name: 'Video Indexer', icon: Scissors, desc: 'Нарезка видео на сцены' },
    { id: 'audio_transcriber', name: 'Audio Transcriber', icon: Mic, desc: 'Транскрибация аудио' },
    { id: 'character_detector', name: 'Character Detector', icon: Users, desc: 'Детекция персонажей' },
    { id: 'smart_matcher', name: 'Smart Matcher', icon: Brain, desc: 'Умный матчинг сцен' },
    { id: 'renderer', name: 'Renderer', icon: Video, desc: 'Рендеринг финального видео' },
    { id: 'character_sequences', name: 'Character Sequences', icon: Package, desc: 'Экспорт XML по персонажам' }
  ];

  // Загрузка проектов при монтировании
  useEffect(() => {
    loadProjects();
  }, []);

  // Polling статусов модулей
  useEffect(() => {
    if (currentView === 'pipeline') {
      const interval = setInterval(() => {
        loadModuleStatuses();
      }, 2000);
      return () => clearInterval(interval);
    }
  }, [currentView]);

  const loadProjects = async () => {
    try {
      const response = await fetch(`${API_URL}/projects`);
      const data = await response.json();
      setProjects(data);
    } catch (err) {
      setError('Не удалось загрузить проекты. Убедись что API запущен.');
      console.error(err);
    }
  };

  const loadModuleStatuses = async () => {
    try {
      const response = await fetch(`${API_URL}/modules/statuses`);
      const data = await response.json();
      setModuleStatuses(data);
    } catch (err) {
      console.error('Failed to load module statuses:', err);
    }
  };

  const handleCreateProject = async () => {
    if (!newProjectName || !videoFile || !audioFile) return;

    setLoading(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append('name', newProjectName);
      formData.append('video', videoFile);
      formData.append('audio', audioFile);

      const response = await fetch(`${API_URL}/projects/create`, {
        method: 'POST',
        body: formData
      });

      if (!response.ok) {
        throw new Error('Failed to create project');
      }

      await loadProjects();
      setShowNewProject(false);
      setNewProjectName('');
      setVideoFile(null);
      setAudioFile(null);
    } catch (err) {
      setError('Ошибка создания проекта: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectProject = async (projectName) => {
    try {
      // Активируем проект
      await fetch(`${API_URL}/projects/${projectName}/activate`, {
        method: 'POST'
      });

      setSelectedProject(projectName);
      await loadModuleStatuses();
      setCurrentView('pipeline');
    } catch (err) {
      setError('Ошибка активации проекта: ' + err.message);
    }
  };

  const handleRunModule = async (moduleId) => {
    try {
      const response = await fetch(`${API_URL}/modules/${moduleId}/run`, {
        method: 'POST'
      });

      if (!response.ok) {
        throw new Error('Failed to start module');
      }

      // Обновляем статусы
      await loadModuleStatuses();
    } catch (err) {
      setError('Ошибка запуска модуля: ' + err.message);
    }
  };

  const getStatusColor = (status) => {
    switch(status) {
      case 'completed': return 'text-emerald-400';
      case 'running': return 'text-blue-400';
      case 'ready': return 'text-gray-400';
      case 'error': return 'text-red-400';
      default: return 'text-gray-600';
    }
  };

  const getStatusIcon = (moduleId) => {
    const status = moduleStatuses[moduleId] || 'ready';
    
    if (status === 'running') return <Loader className="w-5 h-5 animate-spin text-blue-400" />;
    if (status === 'completed') return <Check className="w-5 h-5 text-emerald-400" />;
    if (status === 'error') return <AlertCircle className="w-5 h-5 text-red-400" />;
    return <Play className="w-5 h-5 text-gray-500" />;
  };

  if (currentView === 'projects') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 text-gray-100 p-8">
        <div className="max-w-6xl mx-auto">
          {/* Header */}
          <div className="mb-12">
            <div className="flex items-center gap-3 mb-2">
              <Film className="w-10 h-10 text-purple-400" />
              <h1 className="text-4xl font-bold bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
                SculptorPro
              </h1>
            </div>
            <p className="text-gray-400 text-lg">AI-powered Video Essay Editor</p>
          </div>

          {/* Error Alert */}
          {error && (
            <div className="mb-6 p-4 bg-red-900/30 border border-red-700/50 rounded-lg flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="text-red-300 text-sm">{error}</p>
                <button 
                  onClick={() => setError(null)}
                  className="text-red-400 text-xs mt-1 hover:text-red-300"
                >
                  Закрыть
                </button>
              </div>
            </div>
          )}

          {/* Projects Grid */}
          <div className="mb-8">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-semibold text-gray-200">Проекты</h2>
              <div className="flex gap-2">
                <button
                  onClick={loadProjects}
                  className="flex items-center gap-2 px-4 py-2 bg-gray-700 rounded-lg hover:bg-gray-600 transition-all"
                >
                  <RefreshCw className="w-5 h-5" />
                  Обновить
                </button>
                <button
                  onClick={() => setShowNewProject(true)}
                  className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-purple-600 to-pink-600 rounded-lg hover:from-purple-700 hover:to-pink-700 transition-all"
                >
                  <Plus className="w-5 h-5" />
                  Новый проект
                </button>
              </div>
            </div>

            {projects.length === 0 ? (
              <div className="text-center py-12 text-gray-500">
                <FolderOpen className="w-16 h-16 mx-auto mb-4 opacity-50" />
                <p>Проектов пока нет. Создай первый!</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {projects.map((project) => (
                  <div
                    key={project.name}
                    onClick={() => handleSelectProject(project.name)}
                    className="bg-gray-800/50 backdrop-blur border border-gray-700 rounded-xl p-6 hover:border-purple-500 transition-all cursor-pointer group"
                  >
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-purple-500/20 rounded-lg">
                          <FolderOpen className="w-6 h-6 text-purple-400" />
                        </div>
                        <div>
                          <h3 className="text-xl font-semibold text-gray-100 group-hover:text-purple-400 transition-colors">
                            {project.name}
                          </h3>
                          <p className="text-sm text-gray-500">Нажми чтобы открыть</p>
                        </div>
                      </div>
                    </div>

                    <div className="flex gap-4 text-sm">
                      <div className="flex items-center gap-2">
                        <Film className={`w-4 h-4 ${project.hasVideo ? 'text-emerald-400' : 'text-gray-600'}`} />
                        <span className={project.hasVideo ? 'text-gray-300' : 'text-gray-600'}>
                          Video
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Mic className={`w-4 h-4 ${project.hasAudio ? 'text-emerald-400' : 'text-gray-600'}`} />
                        <span className={project.hasAudio ? 'text-gray-300' : 'text-gray-600'}>
                          Audio
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* New Project Modal */}
          {showNewProject && (
            <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
              <div className="bg-gray-800 border border-gray-700 rounded-2xl p-8 max-w-md w-full">
                <h3 className="text-2xl font-bold text-gray-100 mb-6">Новый проект</h3>
                
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Название проекта
                    </label>
                    <input
                      type="text"
                      value={newProjectName}
                      onChange={(e) => setNewProjectName(e.target.value)}
                      placeholder="my_awesome_essay"
                      className="w-full px-4 py-2 bg-gray-900 border border-gray-700 rounded-lg text-gray-100 focus:outline-none focus:border-purple-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Видео (будет переименовано в movie.mp4)
                    </label>
                    <label className="flex items-center justify-center gap-2 px-4 py-3 bg-gray-900 border-2 border-dashed border-gray-700 rounded-lg cursor-pointer hover:border-purple-500 transition-colors">
                      <Upload className="w-5 h-5 text-gray-500" />
                      <span className="text-gray-400 text-sm">
                        {videoFile ? videoFile.name : 'Выбрать видео'}
                      </span>
                      <input
                        type="file"
                        accept="video/*"
                        onChange={(e) => setVideoFile(e.target.files[0])}
                        className="hidden"
                      />
                    </label>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Аудио (будет переименовано в voice.mp3)
                    </label>
                    <label className="flex items-center justify-center gap-2 px-4 py-3 bg-gray-900 border-2 border-dashed border-gray-700 rounded-lg cursor-pointer hover:border-purple-500 transition-colors">
                      <Upload className="w-5 h-5 text-gray-500" />
                      <span className="text-gray-400 text-sm">
                        {audioFile ? audioFile.name : 'Выбрать аудио'}
                      </span>
                      <input
                        type="file"
                        accept="audio/*"
                        onChange={(e) => setAudioFile(e.target.files[0])}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>

                <div className="flex gap-3 mt-6">
                  <button
                    onClick={() => setShowNewProject(false)}
                    disabled={loading}
                    className="flex-1 px-4 py-2 bg-gray-700 rounded-lg hover:bg-gray-600 transition-colors disabled:opacity-50"
                  >
                    Отмена
                  </button>
                  <button
                    onClick={handleCreateProject}
                    disabled={!newProjectName || !videoFile || !audioFile || loading}
                    className="flex-1 px-4 py-2 bg-gradient-to-r from-purple-600 to-pink-600 rounded-lg hover:from-purple-700 hover:to-pink-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                  >
                    {loading ? (
                      <>
                        <Loader className="w-4 h-4 animate-spin" />
                        Создание...
                      </>
                    ) : (
                      'Создать'
                    )}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Pipeline View
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 text-gray-100 p-8">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <button
            onClick={() => setCurrentView('projects')}
            className="text-gray-400 hover:text-gray-200 mb-4 flex items-center gap-2"
          >
            ← Назад к проектам
          </button>
          <div className="flex items-center gap-3">
            <div className="p-2 bg-purple-500/20 rounded-lg">
              <FolderOpen className="w-8 h-8 text-purple-400" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-gray-100">{selectedProject}</h1>
              <p className="text-gray-400">Pipeline модулей</p>
            </div>
          </div>
        </div>

        {/* Pipeline Steps */}
        <div className="space-y-3">
          {modules.map((module) => {
            const status = moduleStatuses[module.id] || 'ready';
            const isRunning = status === 'running';
            const Icon = module.icon;
            
            return (
              <div
                key={module.id}
                className="bg-gray-800/50 backdrop-blur border border-gray-700 rounded-xl p-6 hover:border-purple-500 transition-all group"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4 flex-1">
                    <div className="flex items-center justify-center w-12 h-12 bg-gray-900 rounded-lg">
                      <Icon className={`w-6 h-6 ${getStatusColor(status)}`} />
                    </div>
                    
                    <div className="flex-1">
                      <h3 className="text-lg font-semibold text-gray-100 mb-1">
                        {module.name}
                      </h3>
                      <p className="text-sm text-gray-500">{module.desc}</p>
                    </div>

                    <div className="flex items-center gap-3">
                      {getStatusIcon(module.id)}
                      
                      <button
                        onClick={() => handleRunModule(module.id)}
                        disabled={isRunning}
                        className="px-4 py-2 bg-purple-600 hover:bg-purple-700 disabled:bg-gray-700 disabled:cursor-not-allowed rounded-lg transition-colors flex items-center gap-2"
                      >
                        {isRunning ? (
                          <>
                            <Loader className="w-4 h-4 animate-spin" />
                            Запуск...
                          </>
                        ) : (
                          <>
                            <Play className="w-4 h-4" />
                            Запустить
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Info Card */}
        <div className="mt-8 p-6 bg-gradient-to-r from-purple-900/30 to-pink-900/30 border border-purple-700/50 rounded-xl">
          <h3 className="text-lg font-semibold text-purple-300 mb-2">💡 Подсказка</h3>
          <p className="text-gray-400 text-sm">
            Запускай модули последовательно сверху вниз. Каждый модуль зависит от результатов предыдущего.
          </p>
        </div>
      </div>
    </div>
  );
};

export default SculptorProUI;