# Создано на Python 3
# Flask веб-приложение для скрапинга веб-сайтов. Предоставляет API для извлечения различных типов данных с веб-страниц
from flask import Flask, render_template, request, jsonify
import requests
from bs4 import BeautifulSoup
import json
from datetime import datetime

# Инициализация Flask приложения
app = Flask(__name__)

class AdvancedScraper:
    """
    Класс для расширенного скрапинга веб-страниц
    Реализует методы извлечения различных типов данных
    """
    
    @staticmethod
    def scrape_website(url, data_type):
        """
        Основной метод скрапинга веб-сайта
        Args:
            url (str): URL целевого веб-сайта
            data_type (str): тип извлекаемых данных ('text', 'headers', 'links', 'images')
        Returns:
            dict: словарь с результатами скрапинга или ошибкой
        """
        try:
            # Автоматическое добавление протокола если отсутствует
            if not url.startswith(('http://', 'https://')):
                url = 'https://' + url
            
            # Заголовки для имитации реального браузера
            headers = {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
            }
            
            # Выполнение HTTP запроса с таймаутом
            response = requests.get(url, headers=headers, timeout=10)
            response.raise_for_status()  # Проверка статуса ответа
            
            # Парсинг HTML контента с помощью BeautifulSoup
            soup = BeautifulSoup(response.content, 'html.parser')
            
            # Маршрутизация к соответствующему методу извлечения данных
            if data_type == 'text':
                return AdvancedScraper.extract_text(soup)
            elif data_type == 'headers':
                return AdvancedScraper.extract_headers(soup)
            elif data_type == 'links':
                return AdvancedScraper.extract_links(soup)
            elif data_type == 'images':
                return AdvancedScraper.extract_images(soup, url)
                
        except Exception as e:
            # Обработка и возврат ошибок
            return {'error': str(e)}
    
    @staticmethod
    def extract_text(soup):
        """
        Извлечение текстового контента со страницы
        Args:
            soup (BeautifulSoup): объект парсера HTML
        Returns:
            dict: текстовые данные и количество элементов
        """
        texts = []
        # Итерация по всем текстовым элементам страницы
        for element in soup.find_all(text=True):
            text = element.strip()
            # Фильтрация коротких и пустых текстов
            if text and len(text) > 10:
                texts.append(text)
        return {
            'type': 'text', 
            'data': texts[:100],  # Ограничение количества элементов
            'count': len(texts)
        }
    
    @staticmethod
    def extract_headers(soup):
        """
        Извлечение заголовков (h1-h6) со страницы
        Args:
            soup (BeautifulSoup): объект парсера HTML
        Returns:
            dict: данные заголовков с уровнями и текстом
        """
        headers = []
        # Поиск заголовков всех уровней (h1-h6)
        for i in range(1, 7):
            for header in soup.find_all(f'h{i}'):
                headers.append({
                    'level': i,  # Уровень заголовка (1-6)
                    'text': header.get_text().strip()  # Текст заголовка
                })
        return {
            'type': 'headers', 
            'data': headers, 
            'count': len(headers)
        }
    
    @staticmethod
    def extract_links(soup):
        """
        Извлечение гиперссылок со страницы
        Args:
            soup (BeautifulSoup): объект парсера HTML
        Returns:
            dict: данные ссылок с текстом и URL
        """
        links = []
        # Поиск всех элементов <a> с атрибутом href
        for link in soup.find_all('a', href=True):
            links.append({
                'text': link.get_text().strip() or '[Без текста]',  # Текст ссылки
                'url': link['href']  # URL ссылки
            })
        return {
            'type': 'links', 
            'data': links[:50],  # Ограничение количества ссылок
            'count': len(links)
        }
    
    @staticmethod
    def extract_images(soup, base_url):
        """
        Извлечение изображений со страницы
        Args:
            soup (BeautifulSoup): объект парсера HTML
            base_url (str): базовый URL для разрешения относительных путей
        Returns:
            dict: данные изображений с src и alt текстом
        """
        images = []
        # Поиск всех элементов <img> с атрибутом src
        for img in soup.find_all('img', src=True):
            src = img['src']
            # Преобразование относительных путей в абсолютные URL
            if not src.startswith(('http://', 'https://')):
                src = requests.compat.urljoin(base_url, src)
            images.append({
                'src': src,  # URL изображения
                'alt': img.get('alt', 'Без описания')  # Альтернативный текст
            })
        return {
            'type': 'images', 
            'data': images[:20],  # Ограничение количества изображений
            'count': len(images)
        }

# Маршруты Flask приложения

@app.route('/')
def index():
    """
    Основной маршрут - отображение главной страницы
    Returns:
        str: HTML шаблон главной страницы
    """
    return render_template('index.html')

@app.route('/scrape', methods=['POST'])
def scrape():
    """
    API endpoint для выполнения скрапинга
    Methods: POST
    Returns:
        JSON: результаты скрапинга или сообщение об ошибке
    """
    # Получение JSON данных из запроса
    data = request.get_json()
    url = data.get('url', '').strip()
    data_type = data.get('data_type', 'text')
    
    # Валидация входных данных
    if not url:
        return jsonify({'error': 'URL не может быть пустым'})
    
    # Выполнение скрапинга
    result = AdvancedScraper.scrape_website(url, data_type)
    
    # Добавление временной метки к результатам
    result['timestamp'] = datetime.now().strftime('%Y-%m-%d %H:%M:%S')
    
    # Возврат результатов в формате JSON
    return jsonify(result)

# Точка входа приложения
if __name__ == '__main__':
    # Запуск Flask приложения в режиме отладки
    app.run(debug=True)