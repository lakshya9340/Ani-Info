import express from "express";
import axios from "axios";
import bodyParser from "body-parser";

const port = 3000;
const app = express();
const API_URL = "https://graphql.anilist.co";

app.use(bodyParser.urlencoded({ extended: true }));

app.use(express.static("public"));

app.set("view engine", "ejs");



app.get("/", async (req, res) => {
  const query = `query($page: Int, $perPage: Int, $type: MediaType,$season:MediaSeason,$year:Int){
  popular : Page(page: $page,perPage: $perPage) {
    media(sort:POPULARITY_DESC, type: $type) {
      title {
        english
        native
        romaji
      }
      coverImage {
        medium,
        large
      }
      isAdult
      id
    }
  }
  trending:Page(page: $page,perPage: $perPage) {
    media(sort: TRENDING_DESC, type: $type) {
      title {
        english
        native
        romaji
      }
      coverImage {
        medium,
        large
      }
      isAdult
      id
    }
  }
  All_time_best:Page(page: $page ,perPage: $perPage) {
    media(sort: SCORE_DESC, type: $type) {
     title {
        english
        native
        romaji
      }
      coverImage {
        medium,
        large
      }
      isAdult
      id 
    }
  }
  Current_Season:Page(page: 1,perPage:10){
    media(season:$season,seasonYear:$year,sort:TRENDING_DESC) {
      title{
        english,
        native
      }
      bannerImage
      coverImage {
        medium,
        large
      }
      id
    }
  }
}`;

const season = getCurrentSeason();
const year = new Date().getFullYear();

const variables = {
    type: "ANIME",
    page: 1,
    perPage: 20,
    season,
    year
  };
  
  
  function getCurrentSeason(){
    const month = new Date().getMonth() + 1;
    if(month >= 1 && month <= 3) return "WINTER";
    if(month >= 4 && month <= 6) return "SPRING";
    if(month >= 7 && month <= 9) return "SUMMER";
    return "FALL"
  }
  try {
    const response = await axios.post(
      API_URL,
      {
        query: query,
        variables: variables,
      },
      {
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
      }
    );
    const Data = response.data.data;
    console.log(Data.Current_Season.media);
    res.render("index", {aniData: Data});
  } catch (error) {
    console.error("Failed to make request:", error.message);
  }

  // res.render("index", { bgImage: `/images/${randomImage()}` });
});

app.post("/results", async (req, res) => {
  console.log(req.body.search);

  const query = `
  query Media($type: MediaType, $search: String, $perPage: Int,$page:Int) {
  Page(page:$page , perPage: $perPage) {
    media(type: $type, search: $search) {
      title {
        english
        native
        romaji
      }
      coverImage {
        medium,
        large
      }
      isAdult
      id
    }
  }
}`;
  const variables = {
    type: "ANIME",
    search: req.body.search,
    page: 1,
    perPage: 15,
  };

  try {
    const response = await axios.post(
      API_URL,
      {
        query: query,
        variables: variables,
      },
      {
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
      }
    );
    const Data = response.data.data.Page;
    // console.log(response.data);
    // console.log(Data.media[0]);
    res.render("results.ejs", {
      aniData: Data.media,
      searchValue: req.body.search,
    });
  } catch (error) {
    console.error("Failed to make request:", error.message);
  }
});

const genreColors = {
  "Action": "red",
  "Adventure": "orange",
  "Comedy": "yellow",
  "Drama": "purple",
  "Ecchi": "pink",
  "Fantasy": "green",
  "Hentai": "darkred",
  "Horror": "black",
  "Mahou Shoujo": "lightpink",
  "Mecha": "indigo",
  "Music": "blue",
  "Mystery": "teal",
  "Psychological": "gray",
  "Romance": "crimson",
  "Sci-Fi": "deepskyblue",
  "Slice of Life": "seagreen",
  "Sports": "limegreen",
  "Supernatural": "violet",
  "Thriller": "darkred"
};

app.post("/submit", async (req, res) => {
  // console.log(req.body.search);

  const query = `
query Media($isMain: Boolean, $language: StaffLanguage, $mediaId: Int) {
  Media(id: $mediaId) {
    title {
      english
      native
      romaji
    }
    startDate {
      year
    }
    endDate {
      year
    }
    genres
    coverImage {
      large
    }
    bannerImage
    description
    rankings {
      rank
      allTime
    }
    studios(isMain: $isMain) {
      nodes {
        name
      }
    }
    status
    episodes
    popularity
    characters {
      edges {
        node {
          image {
            medium
          }
          name {
            full
            native
          }
        }
        role
        voiceActors(language: $language) {
          name {
            full
            native
          }
          image {
            medium
          }
        }
      }
    }
    averageScore
    status
    duration
    staff {
      edges {
        node {
          name {
            full
            native
          }
          image {
            medium
          }
        }
        role
      }
    }
    seasonYear  
  }
}
`;
  console.log(req.body.animeId);


  const variables = {
    mediaId: req.body.animeId,
    language: "JAPANESE"
  };
  try {
    const response = await axios.post(
      API_URL,
      {
        query: query,
        variables: variables,
      },
      {
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
      }
    );
    const Data = response.data.data;
    const characters = Data.Media.characters.edges;
    const staff = Data.Media.staff.edges;
    const allTimeRank = Data.Media.rankings.find((r) => r.allTime === true);
    let studioName = "Unknown";
    const Nodes = Data.Media.studios?.nodes;

    if (Nodes && Nodes.length > 0 && Nodes[0].name) {
      studioName = Nodes[0].name;
      console.log(Nodes[0].name);
    } else {
      console.log("Studio name not found");
    }

    characters.sort((a,b) => {
      if(a.role === b.role) return 0;
      return a.role === "MAIN" ? -1:1;
    })

    console.log(characters)

    res.render("display.ejs", {
      aniData: Data,
      Rank: allTimeRank,
      Studio: studioName,
      Characters:characters,
      genreColors,
      Staff:staff
    });
  } catch (error) {
    console.error("Failed to make request:", error.message);
  }
});

app.listen(port, () => {
  console.log(`Server is running on port ${port}`);
});
