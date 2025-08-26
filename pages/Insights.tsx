
import React, { useState, useEffect } from 'react';
import { useData } from '../context/DataContext';
import { GoogleGenAI } from "@google/genai";
import { LOW_STOCK_THRESHOLD } from '../constants';
import { InsightsIcon, QuestionMarkCircleIcon, SalesIcon, AlertTriangleIcon, TrendingUpIcon, StarIcon } from '../components/icons';
import DashboardCard from '../components/DashboardCard';

// Component to parse and render markdown-like text from Gemini
const FormattedInsights: React.FC<{ content: string }> = ({ content }) => {
    if (!content) return null;

    const createMarkup = (text: string) => {
        const bolded = text.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
        return { __html: bolded };
    };

    const blocks = content.split('\n\n');

    return (
        <div className="space-y-4 text-gray-700 leading-relaxed">
            {blocks.map((block, i) => {
                const trimmedBlock = block.trim();
                if (trimmedBlock.startsWith('## ')) {
                    return <h3 key={i} className="text-xl font-semibold text-gray-800 pt-2" dangerouslySetInnerHTML={createMarkup(trimmedBlock.substring(3))} />;
                }
                if (trimmedBlock.startsWith('* ') || trimmedBlock.startsWith('- ')) {
                    const listItems = trimmedBlock.split('\n');
                    return (
                        <ul key={i} className="list-disc list-inside space-y-1">
                            {listItems.map((item, j) => (
                                <li key={j} dangerouslySetInnerHTML={createMarkup(item.substring(2))} />
                            ))}
                        </ul>
                    );
                }
                if(trimmedBlock) {
                    return <p key={i} dangerouslySetInnerHTML={createMarkup(trimmedBlock)} />;
                }
                return null;
            })}
        </div>
    );
};

interface KeyMetrics {
    totalSales?: string;
    totalProfit?: string;
    topSeller?: { name: string; quantity: number; };
    lowStockItems?: number;
}

const Insights: React.FC = () => {
    const { state } = useData();
    const [insights, setInsights] = useState('');
    const [keyMetrics, setKeyMetrics] = useState<KeyMetrics | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const [apiKey, setApiKey] = useState('');
    const [showKey, setShowKey] = useState(false);
    const [keySaved, setKeySaved] = useState(false);

    const [customQuestion, setCustomQuestion] = useState('');
    const [activeQuery, setActiveQuery] = useState<'general' | 'custom' | null>(null);

    useEffect(() => {
        const savedApiKey = localStorage.getItem('gemini-api-key');
        if (savedApiKey) {
            setApiKey(savedApiKey);
            setKeySaved(true);
        }
    }, []);

    const handleSaveKey = () => {
        if (apiKey.trim() === '') {
            setError("API key cannot be empty.");
            return;
        }
        localStorage.setItem('gemini-api-key', apiKey);
        setKeySaved(true);
        setError(null);
        setShowKey(false);
    };

    const getBusinessContext = () => {
        const { medicines, sales } = state;
        const salesByMedicine = sales.reduce((acc, sale) => {
            acc[sale.medicineName] = (acc[sale.medicineName] || 0) + sale.quantity;
            return acc;
        }, {} as Record<string, number>);

        const topSelling = Object.entries(salesByMedicine).sort(([, qtyA], [, qtyB]) => qtyB - qtyA).slice(0, 5).map(([name, quantity]) => ({ name, quantity }));
        const lowStock = medicines.filter(m => m.stock <= LOW_STOCK_THRESHOLD).map(m => ({ name: m.name, stock: m.stock }));

        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
        const recentSales = sales.filter(s => new Date(s.date) > thirtyDaysAgo);
        const recentTotalSales = recentSales.reduce((sum, s) => sum + s.totalPrice, 0);
        const recentTotalProfit = recentSales.reduce((sum, s) => sum + s.profit, 0);

        return `Data Summary:\n- Total unique medicines in stock: ${medicines.length}\n- Total sales in the last 30 days: ₹${recentTotalSales.toFixed(2)}\n- Total profit in the last 30 days: ₹${recentTotalProfit.toFixed(2)}\n- Top 5 best-selling products (by quantity): ${JSON.stringify(topSelling.length > 0 ? topSelling : 'No sales data yet.')}\n- Products with low stock (${LOW_STOCK_THRESHOLD} or fewer units): ${JSON.stringify(lowStock.length > 0 ? lowStock : 'No products with low stock.')}`;
    };

    const callGeminiAPI = async (prompt: string, queryType: 'general' | 'custom') => {
        if (!keySaved || !apiKey) {
            setError("Please save your Gemini API key first.");
            return;
        }
        setIsLoading(true);
        setError(null);
        setInsights('');
        setKeyMetrics(null);
        setActiveQuery(queryType);

        try {
            const ai = new GoogleGenAI({ apiKey });
            const response = await ai.models.generateContent({
                model: 'gemini-2.5-flash',
                contents: prompt,
                config: {
                    systemInstruction: "You are a helpful and concise business analyst for a local pharmacy. Provide clear, actionable advice using markdown for formatting (use headings like '## Title' and bullet points like '* point').",
                    temperature: 0.5,
                }
            });
            
            const rawText = response.text;

            if (queryType === 'general') {
                const parts = rawText.split('---');
                if (parts.length > 1) {
                    const jsonPart = parts[0];
                    const textPart = parts.slice(1).join('---');
                    try {
                        const sanitizedJson = jsonPart.trim().replace(/```json|```/g, '');
                        const parsedMetrics = JSON.parse(sanitizedJson);
                        setKeyMetrics(parsedMetrics);
                        setInsights(textPart.trim());
                    } catch (e) {
                        console.error("Failed to parse JSON from AI response", e);
                        setInsights(rawText); // Fallback to showing full text
                    }
                } else {
                    setInsights(rawText); // Fallback if separator is missing
                }
            } else {
                setInsights(rawText);
            }
        } catch (err) {
            console.error("Error generating insights:", err);
            setError(err instanceof Error && (err.message.includes('API key not valid') || err.message.includes('permission_denied') || err.message.includes('API_KEY_INVALID')) ? "The provided API key is invalid or lacks permissions. Please check it and try again." : "Failed to generate insights. Please check your network connection and API key.");
        } finally {
            setIsLoading(false);
        }
    };

    const handleGenerateInsights = () => {
        const prompt = `Based on the following pharmacy data summary, first provide a JSON object with key metrics, then a "---" separator, and then provide the detailed textual analysis in markdown. The JSON keys must be camelCase. Do not wrap the JSON in markdown backticks.
        
JSON object format:
{
  "totalSales": "₹XX,XXX.XX",
  "totalProfit": "₹X,XXX.XX",
  "topSeller": { "name": "string", "quantity": number },
  "lowStockItems": number
}

Data Summary:
${getBusinessContext()}

---

After the separator, provide the textual analysis on:
1. **Sales Performance:** Analyze recent sales and top sellers.
2. **Inventory Management:** Highlight urgent restocking needs.
3. **Business Growth Tips:** Suggest 2-3 actionable ideas.
4. **Customer Engagement:** Provide one tip for loyalty.`;
        callGeminiAPI(prompt, 'general');
    };

    const handleAskQuestion = (e: React.FormEvent) => {
        e.preventDefault();
        if (!customQuestion.trim()) return setError("Please enter a question.");
        const prompt = `Based on the following pharmacy data summary, answer the user's specific question. Format your response clearly using markdown.\n\n${getBusinessContext()}\n\nUser's Question: "${customQuestion}"`;
        callGeminiAPI(prompt, 'custom');
    };

    const EyeIcon = () => (<svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>);
    const EyeOffIcon = () => (<svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.542-7 .527-1.666 1.32-3.153 2.29-4.418m5.013-1.488A14.935 14.935 0 0112 5c4.478 0 8.268 2.943 9.542 7a10.05 10.05 0 01-1.228 3.818M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3l18 18" /></svg>);

    return (
        <div>
            <h3 className="text-3xl font-medium text-gray-700">AI Business Insights</h3>

            <div className="mt-8 p-6 bg-white rounded-lg shadow-md">
                <h4 className="text-xl font-semibold text-gray-700">API Key Setup</h4>
                <p className="mt-2 text-sm text-gray-600">Your Google Gemini API key is required to use this feature. It's saved securely in your browser's local storage.</p>
                <div className="mt-4 flex flex-col sm:flex-row items-start sm:items-center gap-4">
                    <div className="relative w-full sm:flex-1">
                        <input type={showKey ? 'text' : 'password'} value={apiKey} onChange={(e) => { setApiKey(e.target.value); setKeySaved(false); }} placeholder="Paste your Gemini API key here" className="w-full pl-3 pr-10 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary focus:border-primary" aria-label="Gemini API Key"/>
                        <button type="button" onClick={() => setShowKey(!showKey)} className="absolute inset-y-0 right-0 flex items-center px-3 text-gray-500 hover:text-gray-700" aria-label={showKey ? "Hide API key" : "Show API key"}>{showKey ? <EyeOffIcon /> : <EyeIcon />}</button>
                    </div>
                    <button onClick={handleSaveKey} className="w-full sm:w-auto px-4 py-2 bg-success text-white font-semibold rounded-md shadow-sm hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-success">Save Key</button>
                </div>
                <div className="mt-3 text-sm flex items-center">
                    {keySaved ? (<span className="text-green-600 font-medium flex items-center"><svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd"></path></svg>API Key is saved.</span>) : (<span className="text-yellow-600 font-medium flex items-center"><svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 3.001-1.742 3.001H4.42c-1.53 0-2.493-1.667-1.743-3.001l5.58-9.92zM10 13a1 1 0 110-2 1 1 0 010 2zm-1-8a1 1 0 011-1h.01a1 1 0 110 2H10a1 1 0 01-1-1z" clipRule="evenodd"></path></svg>API Key needs to be saved.</span>)}
                    <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noopener noreferrer" className="ml-auto text-primary hover:underline font-medium">Get an API Key</a>
                </div>
            </div>

            <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="p-6 bg-white rounded-lg shadow-md flex flex-col items-center text-center">
                    <div className="p-4 bg-primary rounded-full text-white mb-4"><InsightsIcon /></div>
                    <h4 className="text-xl font-semibold text-gray-800">General Business Insights</h4>
                    <p className="mt-2 text-gray-600 flex-grow">Get a high-level overview of your sales, inventory, and growth opportunities based on recent activity.</p>
                    <button onClick={handleGenerateInsights} disabled={isLoading || !keySaved} className="mt-6 w-full px-6 py-3 bg-primary text-white font-semibold rounded-lg shadow-md hover:bg-primary-dark focus:outline-none focus:ring-2 focus:ring-primary focus:ring-opacity-75 disabled:bg-gray-400 disabled:cursor-not-allowed transition-all duration-300">
                        {isLoading && activeQuery === 'general' ? 'Analyzing...' : 'Generate Overview'}
                    </button>
                </div>
                
                <div className="p-6 bg-white rounded-lg shadow-md flex flex-col">
                    <div className="flex flex-col items-center text-center">
                        <div className="p-4 bg-secondary rounded-full text-white mb-4"><QuestionMarkCircleIcon /></div>
                        <h4 className="text-xl font-semibold text-gray-800">Ask a Specific Question</h4>
                    </div>
                    <form onSubmit={handleAskQuestion} className="flex-grow flex flex-col">
                        <div className="flex-grow">
                             <label htmlFor="customQuestion" className="sr-only">Your Question</label>
                             <textarea id="customQuestion" value={customQuestion} onChange={(e) => setCustomQuestion(e.target.value)} rows={3} placeholder="e.g., Which medicines are most profitable?" className="mt-4 w-full p-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary focus:border-primary"></textarea>
                        </div>
                        <button type="submit" disabled={isLoading || !keySaved} className="mt-4 w-full px-6 py-3 bg-secondary text-white font-semibold rounded-lg shadow-md hover:bg-accent focus:outline-none focus:ring-2 focus:ring-secondary focus:ring-opacity-75 disabled:bg-gray-400 disabled:cursor-not-allowed transition-all duration-300">
                           {isLoading && activeQuery === 'custom' ? 'Thinking...' : 'Ask AI'}
                        </button>
                    </form>
                </div>
            </div>
            
            {(isLoading || error || insights || keyMetrics) && (
                <div className="mt-8">
                    <h3 className="text-2xl font-semibold text-gray-700 mb-4">Analysis Result</h3>

                     {isLoading && activeQuery === 'general' && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6 animate-pulse">
                            {Array(4).fill(0).map((_, i) => (<div key={i} className="bg-gray-200 h-28 rounded-lg"></div>))}
                        </div>
                    )}

                    {!isLoading && keyMetrics && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                            {keyMetrics.totalSales && <DashboardCard title="Recent Sales (30d)" value={keyMetrics.totalSales} colorClass="bg-blue-200 text-blue-600" icon={<SalesIcon />} />}
                            {keyMetrics.totalProfit && <DashboardCard title="Recent Profit (30d)" value={keyMetrics.totalProfit} colorClass="bg-green-200 text-green-600" icon={<TrendingUpIcon />} />}
                            {keyMetrics.topSeller?.name && <DashboardCard title="Top Seller" value={keyMetrics.topSeller.name} colorClass="bg-yellow-200 text-yellow-600" icon={<StarIcon />} />}
                            {keyMetrics.lowStockItems != null && <DashboardCard title="Low Stock Items" value={keyMetrics.lowStockItems} colorClass="bg-red-200 text-red-600" icon={<AlertTriangleIcon />} />}
                        </div>
                    )}
                    
                    {isLoading && (
                        <div className="p-6 bg-white rounded-lg shadow-md animate-pulse">
                            <div className="space-y-4"><div className="h-4 bg-gray-200 rounded w-1/4"></div><div className="h-4 bg-gray-200 rounded w-full"></div><div className="h-4 bg-gray-200 rounded w-3/4"></div><div className="h-4 bg-gray-200 rounded w-full"></div><div className="h-4 bg-gray-200 rounded w-1/2"></div></div>
                            <p className="text-center text-gray-500 mt-4">Our AI is processing your data... this may take a moment.</p>
                        </div>
                    )}
                    {error && (<div className="p-4 bg-red-100 border border-red-400 text-red-700 rounded-lg shadow-md" role="alert"><strong className="font-bold">Error:</strong><span className="block sm:inline ml-2">{error}</span></div>)}
                    {insights && (<div className="p-6 bg-light rounded-lg shadow-inner"><FormattedInsights content={insights} /></div>)}
                </div>
            )}
        </div>
    );
};

export default Insights;