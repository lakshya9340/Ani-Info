import express from "express";
import axios from "axios";
import bodyParser from "body-parser";

const port = 3000;
const app = express();
const API_URL = "https://graphql.anilist.co";

app.use(bodyParser.urlencoded({ extended: true }));

app.use(express.static("public"));

app.set("view engine", "ejs");

function randomImage(){
      const images = ["bg1.jpg", "bg2.jpg", "bg3.jpg", "bg4.jpg"];
      const randomImage = images[Math.floor(Math.random() * images.length)];
      return randomImage;   
}

app.get("/", (req, res) => {
  res.render("index", { bgImage: `/images/${randomImage()}` });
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
      bgImage: `/images/${randomImage()}`,
      searchValue: req.body.search,
    });
  } catch (error) {
    console.error("Failed to make request:", error.message);
  }
});

app.post("/submit", async (req, res) => {
  // console.log(req.body.search);

  const query = `
query Media($isMain: Boolean, $mediaId: Int) {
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
  }
}
`;
  console.log(req.body.animeId);
  
  const variables = {
    mediaId: req.body.animeId,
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
    const allTimeRank = Data.Media.rankings.find((r) => r.allTime === true);
    let studioName = "Unknown";
    const Nodes = Data.Media.studios?.nodes;

    if (Nodes && Nodes.length > 0 && Nodes[0].name) {
      studioName = Nodes[0].name;
      console.log(Nodes[0].name);
    } else {
      console.log("Studio name not found");
    }
    console.log(Data.Media);
    res.render("display.ejs", {
      aniData: Data,
      bgImage: `/images/${randomImage()}`,
      Rank: allTimeRank,
      Studio: studioName,
    });
  } catch (error) {
    console.error("Failed to make request:", error.message);
  }
});

app.listen(port, () => {
  console.log(`Server is running on port ${port}`);
});
