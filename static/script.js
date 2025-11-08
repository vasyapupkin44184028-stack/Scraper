// создано на Java Script
//Обеспечивает взаимодействие с пользовательским интерфейсом, отправку запросов на сервер и отображение результатов
class WebScraper {
    constructor() {
        // Инициализация элементов DOM
        this.scrapeBtn = document.getElementById('scrapeBtn');
        this.saveBtn = document.getElementById('saveBtn');
        this.urlInput = document.getElementById('url');
        this.resultsDiv = document.getElementById('results');
        this.loadingDiv = document.getElementById('loading');
        this.errorDiv = document.getElementById('error');
        this.resultsContent = document.getElementById('resultsContent');
        this.resultsCount = document.getElementById('resultsCount');
        this.resultsTime = document.getElementById('resultsTime');
        
        // Привязка событий и центрирование элементов
        this.bindEvents();
        this.centerAllElements();
    }
    
    
    // Привязка обработчиков событий к элементам интерфейса
     
    bindEvents() {
        // Обработчик кнопки запуска скрапинга
        this.scrapeBtn.addEventListener('click', () => this.scrape());
        
        // Обработчик кнопки сохранения результатов
        this.saveBtn.addEventListener('click', () => this.saveResults());
        
        // Обработчик клавиши Enter в поле ввода URL
        this.urlInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.scrape();
            }
        });
    }
    
    //Центрирование всех основных элементов на странице
     
    centerAllElements() {
        const elementsToCenter = [
            '.header',
            '.scraper-form',
            '.loading',
            '.results',
            '.error'
        ];
        
        elementsToCenter.forEach(selector => {
            const element = document.querySelector(selector);
            if (element) {
                element.style.margin = '0 auto';
            }
        });
    }
    
    
    //Основной метод выполнения скрапинга
    //Отправляет запрос на сервер и обрабатывает ответ
     
    async scrape() {
        const url = this.urlInput.value.trim();
        const dataType = document.querySelector('input[name="dataType"]:checked').value;
        
        // Валидация введенного URL
        if (!url) {
            this.showError('Пожалуйста, введите URL сайта');
            return;
        }
        
        // Показать состояние загрузки
        this.showLoading();
        this.hideError();
        this.hideResults();
        
        try {
            // Обновление текста кнопки с анимацией загрузки
            this.scrapeBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Обработка...';
            
            // Отправка POST запроса на сервер
            const response = await fetch('/scrape', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    url: url,
                    data_type: dataType
                })
            });
            
            const data = await response.json();
            
            // Обработка ответа от сервера
            if (data.error) {
                this.showError(data.error);
            } else {
                this.displayResults(data);
            }
            
        } catch (error) {
            this.showError('Ошибка подключения: ' + error.message);
        } finally {
            // Восстановление исходного состояния
            this.hideLoading();
            this.scrapeBtn.innerHTML = '<i class="fas fa-play"></i> Начать скрапинг';
        }
    }
    
    
    //Отображение результатов скрапинга в зависимости от типа данных
    //@param {Object} data - данные, полученные от сервера
    displayResults(data) {
        // Обновление мета-информации о результатах
        this.resultsCount.textContent = `Найдено элементов: ${data.count}`;
        this.resultsTime.textContent = `Время: ${data.timestamp}`;
        
        let content = '';
        
        // Генерация контента в зависимости от типа данных
        if (data.type === 'text') {
            // Отображение текстовых данных в виде сетки
            content += '<div class="results-grid">';
            data.data.forEach((text, index) => {
                content += `
                    <div class="result-item">
                        <div class="result-number">${index + 1}</div>
                        <div class="result-text">${this.escapeHtml(text)}</div>
                    </div>
                `;
            });
            content += '</div>';
        } else if (data.type === 'headers') {
            // Отображение заголовков с визуализацией уровней
            content += '<div class="headers-container">';
            data.data.forEach(header => {
                const headerSize = Math.max(1.5, 2.5 - (header.level * 0.2));
                content += `
                    <div class="result-item header-item">
                        <h${header.level} style="font-size: ${headerSize}em; color: #d63384; margin: 10px 0;">
                            ${this.escapeHtml(header.text)}
                        </h${header.level}>
                        <div class="header-level">Уровень H${header.level}</div>
                    </div>
                `;
            });
            content += '</div>';
        } else if (data.type === 'links') {
            // Отображение ссылок с текстом и URL
            content += '<div class="links-container">';
            data.data.forEach((link, index) => {
                content += `
                    <div class="result-item link-item">
                        <div class="link-number">${index + 1}</div>
                        <div class="link-content">
                            <div class="link-text"><strong>Текст:</strong> ${this.escapeHtml(link.text)}</div>
                            <div class="link-url">
                                <strong>Ссылка:</strong> 
                                <a href="${link.url}" target="_blank" rel="noopener" class="url-link">
                                    <i class="fas fa-external-link-alt"></i> ${this.truncateUrl(link.url)}
                                </a>
                            </div>
                        </div>
                    </div>
                `;
            });
            content += '</div>';
        } else if (data.type === 'images') {
            // Отображение изображений с альтернативным текстом
            content += '<div class="images-grid">';
            data.data.forEach((img, index) => {
                content += `
                    <div class="result-item image-result">
                        <div class="image-number">${index + 1}</div>
                        <div class="image-container">
                            <img src="${img.src}" alt="${img.alt}" 
                                 onerror="this.style.display='none'" 
                                 class="scraped-image">
                            <div class="image-info">
                                <div class="image-alt"><strong>Описание:</strong> ${this.escapeHtml(img.alt)}</div>
                                <div class="image-url">
                                    <a href="${img.src}" target="_blank" rel="noopener" class="url-link">
                                        <i class="fas fa-external-link-alt"></i> Посмотреть изображение
                                    </a>
                                </div>
                            </div>
                        </div>
                    </div>
                `;
            });
            content += '</div>';
        }
        
        // Вставка сгенерированного контента и отображение результатов
        this.resultsContent.innerHTML = content;
        this.showResults();
        
        // Добавление динамических стилей для сеток
        this.addGridStyles();
    }
    
      // Добавление динамических CSS стилей для различных типов отображения результатов
    addGridStyles() {
        const style = document.createElement('style');
        style.textContent = `
            .results-grid {
                display: flex;
                flex-direction: column;
                gap: 15px;
                max-width: 800px;
                margin: 0 auto;
            }
            
            .headers-container {
                display: flex;
                flex-direction: column;
                gap: 20px;
                max-width: 800px;
                margin: 0 auto;
            }
            
            .links-container {
                display: flex;
                flex-direction: column;
                gap: 15px;
                max-width: 800px;
                margin: 0 auto;
            }
            
            .images-grid {
                display: grid;
                grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
                gap: 20px;
                max-width: 900px;
                margin: 0 auto;
            }
            
            .result-number, .link-number, .image-number {
                background: linear-gradient(135deg, #ff6b6b, #d63384);
                color: white;
                width: 35px;
                height: 35px;
                border-radius: 50%;
                display: flex;
                align-items: center;
                justify-content: center;
                font-weight: bold;
                margin-bottom: 10px;
            }
            
            .link-item, .header-item {
                text-align: left;
            }
            
            .url-link {
                color: #d63384;
                text-decoration: none;
                font-weight: 600;
            }
            
            .url-link:hover {
                text-decoration: underline;
            }
            
            .scraped-image {
                border: 3px solid #ffe6e6;
                border-radius: 12px;
                transition: all 0.3s;
            }
            
            .scraped-image:hover {
                border-color: #ff6b6b;
                transform: scale(1.05);
            }
            
            .image-info {
                margin-top: 15px;
                text-align: center;
            }
            
            .header-level {
                font-size: 0.9em;
                color: #ff6b6b;
                margin-top: 5px;
                font-style: italic;
            }
        `;
        
        // Удаление старых стилей перед добавлением новых
        const oldStyle = document.getElementById('dynamic-styles');
        if (oldStyle) oldStyle.remove();
        
        style.id = 'dynamic-styles';
        document.head.appendChild(style);
    }
    
    /**
     * Обрезка длинных URL для удобного отображения
     * @param {string} url - исходный URL
     * @param {number} maxLength - максимальная длина
     * @returns {string} обрезанный URL
     */
    truncateUrl(url, maxLength = 50) {
        return url.length > maxLength ? url.substring(0, maxLength) + '...' : url;
    }
    
    /**
     * Сохранение результатов в текстовый файл
     */
    saveResults() {
        const content = this.resultsContent.innerText;
        
        // Проверка наличия данных для сохранения
        if (!content.trim()) {
            this.showError('Нет данных для сохранения');
            return;
        }
        
        // Создание и скачивание файла
        const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `scraping_results_${new Date().getTime()}.txt`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        // Показ сообщения об успешном сохранении
        this.showTempMessage('Результаты успешно сохранены!', 'success');
    }
    
    /**
     * Показ временного сообщения пользователю
     * @param {string} message - текст сообщения
     * @param {string} type - тип сообщения
     */
    showTempMessage(message, type = 'info') {
        const messageDiv = document.createElement('div');
        messageDiv.className = `temp-message ${type}`;
        messageDiv.textContent = message;
        messageDiv.style.cssText = `
            position: fixed;
            top: 20px;
            left: 50%;
            transform: translateX(-50%);
            background: ${type === 'success' ? '#d4edda' : '#fff3cd'};
            color: ${type === 'success' ? '#155724' : '#856404'};
            padding: 15px 25px;
            border-radius: 8px;
            box-shadow: 0 5px 15px rgba(0,0,0,0.2);
            z-index: 1000;
            font-weight: 600;
        `;
        
        document.body.appendChild(messageDiv);
        
        // Автоматическое удаление сообщения через 3 секунды
        setTimeout(() => {
            messageDiv.remove();
        }, 3000);
    }
    
    /**
     * Экранирование HTML для безопасного отображения текста
     * @param {string} text - исходный текст
     * @returns {string} экранированный текст
     */
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
    
    // Методы управления видимостью элементов UI
    
    showLoading() {
        this.scrapeBtn.disabled = true;
        this.loadingDiv.classList.remove('hidden');
    }
    
    hideLoading() {
        this.scrapeBtn.disabled = false;
        this.loadingDiv.classList.add('hidden');
    }
    
    showResults() {
        this.resultsDiv.classList.remove('hidden');
        // Плавная прокрутка к результатам
        this.resultsDiv.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    
    hideResults() {
        this.resultsDiv.classList.add('hidden');
    }
    
    showError(message) {
        this.errorDiv.querySelector('#errorMessage').textContent = message;
        this.errorDiv.classList.remove('hidden');
        // Плавная прокрутка к сообщению об ошибке
        this.errorDiv.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    
    hideError() {
        this.errorDiv.classList.add('hidden');
    }
}

// Инициализация приложения после загрузки DOM
document.addEventListener('DOMContentLoaded', () => {
    new WebScraper();
    
    // Анимация появления элементов при загрузке страницы
    const elements = document.querySelectorAll('.header, .scraper-form');
    elements.forEach((element, index) => {
        element.style.opacity = '0';
        element.style.transform = 'translateY(20px)';
        
        setTimeout(() => {
            element.style.transition = 'all 0.6s ease';
            element.style.opacity = '1';
            element.style.transform = 'translateY(0)';
        }, index * 200);
    });
});