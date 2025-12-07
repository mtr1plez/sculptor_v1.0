#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
Автоматический фиксер кодировки для всех Python файлов в проекте
Добавляет UTF-8 объявление в начало каждого файла
"""

import os
from pathlib import Path

# UTF-8 header для добавления
UTF8_HEADER = """# -*- coding: utf-8 -*-
"""

def fix_file_encoding(filepath):
    """Добавляет UTF-8 декларацию в начало файла если её нет"""
    try:
        with open(filepath, 'r', encoding='utf-8') as f:
            content = f.read()
        
        # Проверяем есть ли уже UTF-8 декларация
        if '# -*- coding: utf-8 -*-' in content or '# coding: utf-8' in content:
            return False
        
        # Добавляем UTF-8 декларацию
        if content.startswith('#!'):
            # Если есть shebang, добавляем после него
            lines = content.split('\n', 1)
            new_content = lines[0] + '\n' + UTF8_HEADER + (lines[1] if len(lines) > 1 else '')
        else:
            new_content = UTF8_HEADER + content
        
        # Сохраняем
        with open(filepath, 'w', encoding='utf-8') as f:
            f.write(new_content)
        
        return True
    
    except Exception as e:
        print(f"❌ Ошибка обработки {filepath}: {e}")
        return False

def fix_all_python_files():
    """Обрабатывает все Python файлы в src/"""
    src_dir = Path('src')
    
    if not src_dir.exists():
        print("❌ Папка src/ не найдена!")
        return
    
    fixed_count = 0
    total_count = 0
    
    print("🔧 Исправляю кодировку в Python файлах...\n")
    
    for py_file in src_dir.glob('*.py'):
        total_count += 1
        if fix_file_encoding(py_file):
            print(f"✅ {py_file.name}")
            fixed_count += 1
        else:
            print(f"⏭️  {py_file.name} (уже имеет UTF-8)")
    
    print(f"\n📊 Обработано: {total_count} файлов")
    print(f"   Исправлено: {fixed_count}")
    print(f"   Пропущено: {total_count - fixed_count}")
    
    if fixed_count > 0:
        print("\n✅ Кодировка исправлена! Теперь эмодзи будут работать.")
    else:
        print("\n✅ Все файлы уже имеют правильную кодировку.")

if __name__ == "__main__":
    fix_all_python_files()