from flask import Flask, jsonify, request
from flask_cors import CORS
import sys
import os
from pathlib import Path
import shutil
import subprocess
import threading

# Добавляем src в путь для импорта
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))

from src.project_manager import ProjectManager
from src.utils import load_config

app = Flask(__name__)
CORS(app)  # Разрешаем запросы с фронтенда

pm = ProjectManager()

# Хранилище для логов запущенных модулей
module_logs = {}
module_status = {}


@app.route('/api/projects', methods=['GET'])
def get_projects():
    """Получение списка всех проектов"""
    try:
        projects_list = pm.list_projects()
        
        result = []
        for project_name in projects_list:
            info = pm.get_project_info(project_name)
            result.append({
                'name': project_name,
                'hasVideo': info['has_video'],
                'hasAudio': info['has_audio'],
                'status': 'ready' if (info['has_video'] and info['has_audio']) else 'incomplete',
                'progress': {
                    'frames': info['has_frames'],
                    'transcript': info['has_transcript'],
                    'embeddings': info['has_embeddings'],
                    'characters': info['has_characters'],
                    'edit_plan': info['has_edit_plan']
                }
            })
        
        return jsonify(result)
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@app.route('/api/projects/current', methods=['GET'])
def get_current_project():
    """Получение текущего активного проекта"""
    try:
        cfg = load_config()
        current = cfg.get('current_project')
        
        if current:
            info = pm.get_project_info(current)
            return jsonify({
                'name': current,
                'hasVideo': info['has_video'],
                'hasAudio': info['has_audio'],
                'status': 'ready' if (info['has_video'] and info['has_audio']) else 'incomplete',
                'progress': {
                    'frames': info['has_frames'],
                    'transcript': info['has_transcript'],
                    'embeddings': info['has_embeddings'],
                    'characters': info['has_characters'],
                    'edit_plan': info['has_edit_plan']
                }
            })
        else:
            return jsonify({'error': 'No active project'}), 404
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@app.route('/api/projects/create', methods=['POST'])
def create_project():
    """Создание нового проекта с загрузкой файлов"""
    try:
        data = request.form
        project_name = data.get('name')
        
        if not project_name:
            return jsonify({'error': 'Project name is required'}), 400
        
        # Проверяем что файлы присутствуют
        if 'video' not in request.files or 'audio' not in request.files:
            return jsonify({'error': 'Video and audio files are required'}), 400
        
        video = request.files['video']
        audio = request.files['audio']
        
        if not video.filename or not audio.filename:
            return jsonify({'error': 'Empty files provided'}), 400
        
        # Создаем структуру проекта
        project_path = pm.create_project(project_name)
        
        # Сохраняем видео как movie.mp4 (независимо от исходного расширения)
        video_final_path = project_path / 'input' / 'movie.mp4'
        video.save(str(video_final_path))
        print(f"✅ Сохранено видео: {video_final_path}")
        
        # Сохраняем аудио как voice.mp3 (независимо от исходного расширения)
        audio_final_path = project_path / 'input' / 'voice.mp3'
        audio.save(str(audio_final_path))
        print(f"✅ Сохранено аудио: {audio_final_path}")
        
        # Делаем проект активным
        pm.update_config(project_name)
        
        return jsonify({
            'message': 'Project created successfully',
            'name': project_name,
            'path': str(project_path),
            'video': str(video_final_path),
            'audio': str(audio_final_path)
        })
    
    except Exception as e:
        print(f"❌ Ошибка создания проекта: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({'error': str(e)}), 500


@app.route('/api/projects/<project_name>/activate', methods=['POST'])
def activate_project(project_name):
    """Активация проекта"""
    try:
        projects = pm.list_projects()
        
        if project_name not in projects:
            return jsonify({'error': 'Project not found'}), 404
        
        pm.update_config(project_name)
        
        return jsonify({
            'message': f'Project {project_name} activated',
            'name': project_name
        })
    
    except Exception as e:
        return jsonify({'error': str(e)}), 500


def run_module_task(module_id, project_name):
    """Запуск модуля в отдельном потоке"""
    try:
        module_status[module_id] = 'running'
        module_logs[module_id] = []
        
        print(f"\n🚀 Запуск модуля: {module_id}")
        
        # Маппинг модулей на скрипты
        module_scripts = {
            'video_indexer': 'src/video_indexer.py',
            'audio_transcriber': 'src/audio_transcriber.py',
            'character_detector': 'src/character_detector.py',
            'smart_matcher': 'src/smart_matcher.py',
            'flicker_fixer': 'src/flicker_fixer.py',
            'timeline_exporter': 'src/timeline_exporter.py',
            'premiere_timeline': 'src/premiere_timeline.py',
            'renderer': 'src/renderer.py',
            'character_sequences': 'src/character_sequences_exporter.py'
        }
        
        script = module_scripts.get(module_id)
        if not script:
            module_status[module_id] = 'error'
            module_logs[module_id].append(f'Unknown module: {module_id}')
            print(f"❌ Неизвестный модуль: {module_id}")
            return
        
        # Проверяем существование скрипта
        if not os.path.exists(script):
            module_status[module_id] = 'error'
            module_logs[module_id].append(f'Script not found: {script}')
            print(f"❌ Скрипт не найден: {script}")
            return
        
        print(f"   Запуск скрипта: {script}")
        
        # Создаем окружение с UTF-8
        env = os.environ.copy()
        env['PYTHONIOENCODING'] = 'utf-8'
        
        # Запускаем скрипт с UTF-8
        process = subprocess.Popen(
            ['python', '-u', script],  # -u для unbuffered output
            stdout=subprocess.PIPE,
            stderr=subprocess.STDOUT,
            text=True,
            bufsize=1,
            universal_newlines=True,
            encoding='utf-8',
            errors='replace',  # Заменяем проблемные символы
            env=env
        )
        
        # Читаем вывод построчно
        for line in iter(process.stdout.readline, ''):
            if line:
                clean_line = line.strip()
                if clean_line:
                    module_logs[module_id].append(clean_line)
                    print(f"   {clean_line}")
        
        process.wait()
        
        if process.returncode == 0:
            module_status[module_id] = 'completed'
            module_logs[module_id].append('✅ Модуль завершен успешно')
            print(f"✅ Модуль {module_id} завершен успешно")
        else:
            module_status[module_id] = 'error'
            module_logs[module_id].append(f'❌ Ошибка: код выхода {process.returncode}')
            print(f"❌ Модуль {module_id} завершен с ошибкой: {process.returncode}")
    
    except Exception as e:
        module_status[module_id] = 'error'
        error_msg = f'Error: {str(e)}'
        module_logs[module_id].append(error_msg)
        print(f"❌ Ошибка запуска модуля {module_id}: {e}")
        import traceback
        traceback.print_exc()


@app.route('/api/modules/<module_id>/run', methods=['POST'])
def run_module(module_id):
    """Запуск модуля"""
    try:
        # Получаем текущий проект
        cfg = load_config()
        current_project = cfg.get('current_project')
        
        if not current_project:
            return jsonify({'error': 'No active project'}), 400
        
        # Проверяем что модуль не запущен
        if module_status.get(module_id) == 'running':
            return jsonify({'error': 'Module is already running'}), 400
        
        # Запускаем в отдельном потоке
        thread = threading.Thread(
            target=run_module_task,
            args=(module_id, current_project)
        )
        thread.daemon = True
        thread.start()
        
        return jsonify({
            'message': f'Module {module_id} started',
            'status': 'running'
        })
    
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@app.route('/api/modules/<module_id>/logs', methods=['GET'])
def get_module_logs(module_id):
    """Получение логов модуля"""
    return jsonify({
        'module': module_id,
        'status': module_status.get(module_id, 'idle'),
        'logs': module_logs.get(module_id, [])[-50:]  # Последние 50 строк
    })


@app.route('/api/modules/statuses', methods=['GET'])
def get_all_module_statuses():
    """Получение статусов всех модулей для текущего проекта"""
    try:
        cfg = load_config()
        current_project = cfg.get('current_project')
        
        if not current_project:
            return jsonify({'error': 'No active project'}), 400
        
        info = pm.get_project_info(current_project)
        
        # Определяем статус каждого модуля на основе файлов
        statuses = {
            'video_indexer': 'completed' if info['has_frames'] else 'ready',
            'audio_transcriber': 'completed' if info['has_transcript'] else 'ready',
            'character_detector': 'completed' if info['has_characters'] else 'ready',
            'smart_matcher': 'completed' if info['has_edit_plan'] else 'ready',
            'flicker_fixer': 'ready',  # Опциональный, всегда ready
            'timeline_exporter': 'ready',  # Опциональный
            'premiere_timeline': 'ready',  # Опциональный
            'renderer': 'ready',
            'character_sequences': 'ready'
        }
        
        # Обновляем если модуль запущен
        for module_id, status in module_status.items():
            if status == 'running':
                statuses[module_id] = 'running'
        
        return jsonify(statuses)
    
    except Exception as e:
        return jsonify({'error': str(e)}), 500


if __name__ == '__main__':
    print("🚀 SculptorPro API Server")
    print("📡 Running on http://localhost:5000")
    print("💡 Фронтенд должен быть на http://localhost:5173\n")
    
    app.run(debug=True, port=5000, host='0.0.0.0')