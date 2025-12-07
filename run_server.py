import sys
import asyncio
import os

def main():
    """
    Специальный скрипт запуска для Windows.
    Настраивает EventLoopPolicy ДО импорта uvicorn.
    """
    
    # 1. Жестко фиксим политику AsyncIO для Windows
    if sys.platform.startswith("win"):
        # Используем SelectorEventLoop, он стабилен на Windows
        asyncio.set_event_loop_policy(asyncio.WindowsSelectorEventLoopPolicy())
        print("🔧 Windows SelectorEventLoopPolicy activated.")

    # 2. Только ТЕПЕРЬ импортируем uvicorn
    import uvicorn

    # 3. Настраиваем запуск
    # reload=True включает авто-перезагрузку при изменении кода
    # loop="asyncio" говорит uvicorn'у использовать ту политику, что мы задали выше
    print("🚀 Starting Server via run_server.py...")
    
    uvicorn.run(
        "api.server:app",
        host="0.0.0.0",
        port=8000,
        reload=True,        # Включить hot-reload
        loop="asyncio",     # ВАЖНО: использовать стандартный asyncio loop (наш Selector)
        log_level="info"
    )

if __name__ == "__main__":
    main()