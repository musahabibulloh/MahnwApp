const baseUrl = process.env.KOMIKU_URL || 'https://komiku.org';
const baseApi = process.env.API_KOMIKU_URL || 'https://api.komiku.org';

module.exports = {
    baseApi,
    baseUrl
}