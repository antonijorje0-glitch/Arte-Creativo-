/**
 * Gancho modular para el futuro Chatbot de IA de Preguntas Frecuentes.
 * Cuando termines tu Chatbot IA, solo actívalo o pega el link en el panel /admin
 * (sección Empresa -> Chatbot IA) y se cargará automáticamente en toda la web.
 */

export function initChatbotHook(chatbotConfig) {
  if (!chatbotConfig || !chatbotConfig.enabled || !chatbotConfig.embedScriptUrl) {
    return;
  }

  const existing = document.getElementById('ac-ai-chatbot-script');
  if (existing) return;

  const script = document.createElement('script');
  script.id = 'ac-ai-chatbot-script';
  script.src = chatbotConfig.embedScriptUrl;
  script.async = true;
  if (chatbotConfig.webhookUrl) {
    script.dataset.webhookUrl = chatbotConfig.webhookUrl;
  }
  document.body.appendChild(script);
}
