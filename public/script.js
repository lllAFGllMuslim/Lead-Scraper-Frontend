class BusinessScraper {
    constructor() {
        this.init();
    }

    init() {
        this.loadAvailablePlatforms();
        this.bindEvents();
        this.loadExistingData();
    }

    async loadAvailablePlatforms() {
        try {
            const response = await fetch('/api/scrapers');
            const data = await response.json();
            
            if (data.success) {
                this.renderPlatforms(data.scrapers);
            }
        } catch (error) {
            console.error('Error loading platforms:', error);
        }
    }

    renderPlatforms(scrapers) {
        const container = document.getElementById('platformsContainer');
        const platformNames = {
            google_maps: 'Google Maps',
            google_search: 'Google Search',
            yelp: 'Yelp',
            justdial: 'JustDial',
            indiamart: 'IndiaMart'
        };

        container.innerHTML = scrapers.map(scraper => `
            <label class="flex items-center p-3 bg-gray-800 rounded-lg hover:bg-gray-700 transition cursor-pointer">
                <input type="checkbox" name="platforms" value="${scraper}" checked
                       class="text-blue-600 bg-gray-800 border-gray-600 rounded focus:ring-blue-500">
                <span class="ml-3 text-gray-300">${platformNames[scraper] || scraper}</span>
            </label>
        `).join('');
    }

    bindEvents() {
        const form = document.getElementById('scraperForm');
        const exportBtn = document.getElementById('exportBtn');
        const clearBtn = document.getElementById('clearBtn');
        const refreshBtn = document.getElementById('refreshDataBtn');

        form.addEventListener('submit', (e) => this.handleSubmit(e));
        exportBtn.addEventListener('click', () => this.exportData());
        clearBtn.addEventListener('click', () => this.clearData());
        refreshBtn.addEventListener('click', () => this.loadExistingData());
    }

    async handleSubmit(e) {
        e.preventDefault();
        
        const formData = new FormData(e.target);
        const query = formData.get('query');
        const location = formData.get('location');
        const maxResults = formData.get('maxResults');
        const concurrent = formData.get('concurrent') === 'true';
        
        const selectedPlatforms = Array.from(document.querySelectorAll('input[name="platforms"]:checked'))
            .map(input => input.value);

        if (selectedPlatforms.length === 0) {
            alert('Please select at least one platform');
            return;
        }

        await this.startScraping({
            query,
            location,
            maxResults: parseInt(maxResults),
            platforms: selectedPlatforms,
            concurrent
        });
    }

    async startScraping(options) {
        this.showProgress();
        this.updateProgress(0, 'Starting scraping process...');
        
        const scrapeBtn = document.getElementById('scrapeBtn');
        scrapeBtn.disabled = true;
        scrapeBtn.textContent = 'Scraping...';

        try {
            const response = await fetch('/api/scrape-all', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(options)
            });

            const data = await response.json();
            
            if (data.success) {
                this.displayResults(data.data);
                this.updateProgress(100, 'Scraping completed successfully!');
                this.loadExistingData();
            } else {
                throw new Error(data.error);
            }
        } catch (error) {
            console.error('Scraping error:', error);
            this.updateProgress(0, `Error: ${error.message}`);
        } finally {
            scrapeBtn.disabled = false;
            scrapeBtn.textContent = 'Start Scraping';
        }
    }

    showProgress() {
        const progressSection = document.getElementById('progressSection');
        progressSection.classList.remove('hidden');
        progressSection.classList.add('fade-in');
    }

    updateProgress(percentage, message, platform = '') {
        const progressBar = document.getElementById('progressBar');
        const progressText = document.getElementById('progressText');
        const currentPlatform = document.getElementById('currentPlatform');

        progressBar.style.width = `${percentage}%`;
        progressText.textContent = message;
        currentPlatform.textContent = platform;
    }

    displayResults(data) {
        const resultsSection = document.getElementById('resultsSection');
        const resultsContainer = document.getElementById('resultsContainer');
        const resultsSummary = document.getElementById('resultsSummary');

        // Show results section
        resultsSection.classList.remove('hidden');
        resultsSection.classList.add('fade-in');

        // Update summary
        resultsSummary.textContent = `Total: ${data.summary.totalResults} results from ${data.totalScrapers} platforms`;

        // Render platform results
        resultsContainer.innerHTML = Object.entries(data.results).map(([platform, result]) => `
            <div class="bg-gray-800 rounded-lg p-6 mb-4">
                <div class="flex justify-between items-center mb-4">
                    <h4 class="text-lg font-semibold text-white capitalize">${platform.replace('_', ' ')}</h4>
                    <div class="flex space-x-4">
                        <span class="bg-green-600 text-white px-3 py-1 rounded-full text-sm">
                            ${result.total} results
                        </span>
                        ${result.errors.length > 0 ? `
                            <span class="bg-red-600 text-white px-3 py-1 rounded-full text-sm">
                                ${result.errors.length} errors
                            </span>
                        ` : ''}
                    </div>
                </div>
                
                ${result.results.length > 0 ? `
                    <div class="grid gap-4">
                        ${result.results.slice(0, 3).map(business => `
                            <div class="bg-gray-700 p-4 rounded-lg">
                                <h5 class="font-medium text-white mb-2">${business.businessName}</h5>
                                <div class="grid grid-cols-1 md:grid-cols-3 gap-2 text-sm text-gray-300">
                                    ${business.email ? `<div>📧 ${business.email}</div>` : ''}
                                    ${business.phone ? `<div>📞 ${business.phone}</div>` : ''}
                                    ${business.website ? `<div>🌐 <a href="${business.website}" target="_blank" class="text-blue-400 hover:underline">Website</a></div>` : ''}
                                </div>
                            </div>
                        `).join('')}
                        ${result.results.length > 3 ? `
                            <div class="text-center text-gray-400 text-sm">
                                ... and ${result.results.length - 3} more results
                            </div>
                        ` : ''}
                    </div>
                ` : '<p class="text-gray-400">No results found</p>'}
                
                ${result.errors.length > 0 ? `
                    <div class="mt-4 p-4 bg-red-900 bg-opacity-50 rounded-lg">
                        <h6 class="text-red-400 font-medium mb-2">Errors:</h6>
                        <ul class="text-red-300 text-sm">
                            ${result.errors.map(error => `<li>• ${error}</li>`).join('')}
                        </ul>
                    </div>
                ` : ''}
            </div>
        `).join('');
    }

    async loadExistingData() {
        try {
            const response = await fetch('/api/data?limit=100');
            const data = await response.json();
            
            if (data.success && data.data.length > 0) {
                this.displayDataTable(data.data);
            }
        } catch (error) {
            console.error('Error loading existing data:', error);
        }
    }

    displayDataTable(data) {
        const dataSection = document.getElementById('dataSection');
        const tableBody = document.getElementById('dataTableBody');

        dataSection.classList.remove('hidden');

        tableBody.innerHTML = data.map(business => `
            <tr class="bg-gray-800 border-b border-gray-700 hover:bg-gray-700">
                <td class="px-6 py-4 font-medium text-white">${business.businessName || 'N/A'}</td>
                <td class="px-6 py-4">
                    ${business.email ? `<a href="mailto:${business.email}" class="text-blue-400 hover:underline">${business.email}</a>` : 'N/A'}
                </td>
                <td class="px-6 py-4">
                    ${business.phone ? `<a href="tel:${business.phone}" class="text-green-400 hover:underline">${business.phone}</a>` : 'N/A'}
                </td>
                <td class="px-6 py-4">
                    ${business.website ? `<a href="${business.website}" target="_blank" class="text-blue-400 hover:underline">Visit</a>` : 'N/A'}
                </td>
                <td class="px-6 py-4">
                    <span class="bg-blue-600 text-white px-2 py-1 rounded text-xs">${business.source}</span>
                </td>
            </tr>
        `).join('');
    }

    async exportData() {
        try {
            const response = await fetch('/api/export');
            const data = await response.json();
            
            if (data.success) {
                alert(`Data exported successfully! ${data.recordCount} records saved to ${data.filePath}`);
            } else {
                throw new Error(data.error);
            }
        } catch (error) {
            console.error('Export error:', error);
            alert(`Export failed: ${error.message}`);
        }
    }

    async clearData() {
        if (confirm('Are you sure you want to clear all scraped data? This action cannot be undone.')) {
            try {
                const response = await fetch('/api/data', { method: 'DELETE' });
                const data = await response.json();
                
                if (data.success) {
                    alert('All data cleared successfully!');
                    this.loadExistingData();
                    
                    // Hide results sections
                    document.getElementById('resultsSection').classList.add('hidden');
                    document.getElementById('dataSection').classList.add('hidden');
                } else {
                    throw new Error(data.error);
                }
            } catch (error) {
                console.error('Clear data error:', error);
                alert(`Clear data failed: ${error.message}`);
            }
        }
    }
}

// Initialize the application
document.addEventListener('DOMContentLoaded', () => {
    new BusinessScraper();
});