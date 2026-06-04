const axios = require('axios');
const cheerio = require('cheerio');
axios.get('https://api.komiku.org/manga/?tipe=manhwa')
  .then(res => {
    const $ = cheerio.load(res.data);
    const element = $('.bge');
    var manga_list = [];
    var title, type, updated_on, endpoint, thumb, chapter;

    element.each((idx, el) => {
      try {
        title = $(el).find(".kan > a").find("h3").text().trim();
        endpoint = $(el).find("a").attr("href").replace("https://komiku.org/manga/", "");
        type = $(el).find(".bgei > a").find(".tpe1_inf > b").text().trim();
        updated_on = $(el).find(".kan > span").text().split("• ")[1]?.trim();
        thumb = $(el).find(".bgei > a").find("img").attr("src");
        chapter = $(el)
          .find("div.kan > div:nth-child(5) > a > span:nth-child(2)")
          .text();
        manga_list.push({
          title, thumb, type, updated_on, endpoint, chapter
        });
      } catch (e) {
        console.log("Error in loop:", e);
      }
    });
    console.log(manga_list);
  })
  .catch(console.error);
