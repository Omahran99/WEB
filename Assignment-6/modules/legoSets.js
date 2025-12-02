// modules/legoSets.js

require('dotenv').config();
require('pg'); // ensure postgres driver is available (helps on Vercel)
const Sequelize = require('sequelize');
const path = require("path");

class LegoData {
  constructor() {
    // 1. Create Sequelize instance using env vars (.env must have PGDATABASE, PGUSER, etc.)
    this.sequelize = new Sequelize(
      process.env.PGDATABASE,   // database name
      process.env.PGUSER,       // username
      process.env.PGPASSWORD,   // password
      {
        host: process.env.PGHOST,
        port: process.env.PGPORT || 5432,
        dialect: 'postgres',
        dialectModule: require('pg'),
        logging: false,
        dialectOptions: {
          ssl: {
            require: true,
            rejectUnauthorized: false
          }
        }
      }
    );

    // 2. Define Theme model
    this.Theme = this.sequelize.define('Theme', {
      id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true
      },
      name: {
        type: Sequelize.STRING
      }
    }, {
      timestamps: false
    });

    // 3. Define Set model
    this.Set = this.sequelize.define('Set', {
      set_num: {
        type: Sequelize.STRING,
        primaryKey: true
      },
      name: {
        type: Sequelize.STRING
      },
      year: {
        type: Sequelize.INTEGER
      },
      num_parts: {
        type: Sequelize.INTEGER
      },
      theme_id: {
        type: Sequelize.INTEGER
      },
      img_url: {
        type: Sequelize.STRING
      }
    }, {
      timestamps: false
    });

    // 4. Association: each Set belongs to one Theme
    this.Set.belongsTo(this.Theme, { foreignKey: 'theme_id' });

    // lazy init
    this.initPromise = null;
  }

  // ---- Initialization & seeding ----

  async initialize() {
    await this.sequelize.authenticate();
    await this.sequelize.sync();

    // Seed DB from JSON if empty (helpful for Neon when starting fresh)
    const themeCount = await this.Theme.count();
    const setCount = await this.Set.count();

    if (themeCount === 0 && setCount === 0) {
      try {
        const themeDataPath = path.join(__dirname, "..", "themeData.json");
        const setDataPath = path.join(__dirname, "..", "setData.json");

        const themeData = require(themeDataPath);
        const setData = require(setDataPath);

        await this.Theme.bulkCreate(themeData);
        await this.Set.bulkCreate(setData);

        console.log("✅ Seeded Themes and Sets from JSON");
      } catch (err) {
        console.error("❌ Error seeding DB from JSON:", err);
      }
    } else {
      console.log("✅ DB already has data, skipping seed");
    }
  }

  async _ensureInit() {
    if (!this.initPromise) {
      this.initPromise = this.initialize();
    }
    return this.initPromise;
  }

  // ---- GET functionality using Sequelize ----

  async getAllSets() {
    await this._ensureInit();

    return this.Set.findAll({
      include: [this.Theme]
    });
  }

  async getSets() {
    return this.getAllSets();
  }

  async getSetByNum(setNum) {
    await this._ensureInit();

    const sets = await this.Set.findAll({
      include: [this.Theme],
      where: { set_num: setNum }
    });

    if (sets.length > 0) {
      return sets[0];
    } else {
      throw "Unable to find requested set";
    }
  }

  async getSetsByTheme(theme) {
    await this._ensureInit();

    const sets = await this.Set.findAll({
      include: [this.Theme],
      where: {
        '$Theme.name$': {
          [Sequelize.Op.iLike]: `%${theme}%`
        }
      }
    });

    if (sets.length > 0) {
      return sets;
    } else {
      throw "Unable to find requested sets";
    }
  }

  async getAllThemes() {
    await this._ensureInit();
    return this.Theme.findAll();
  }

  // ---- Add / Delete Sets ----

  async addSet(newSet) {
    await this._ensureInit();

    try {
      await this.Set.create({
        set_num: String(newSet.set_num),
        name: String(newSet.name),
        year: Number(newSet.year),
        num_parts: Number(newSet.num_parts),
        theme_id: Number(newSet.theme_id),
        img_url: String(newSet.img_url)
      });
    } catch (err) {
      if (err && err.errors && err.errors.length > 0) {
        throw err.errors[0].message;
      }
      throw err;
    }
  }

  async deleteSetByNum(setNum) {
    await this._ensureInit();

    try {
      const deletedCount = await this.Set.destroy({
        where: { set_num: setNum }
      });

      if (deletedCount === 0) {
        throw "set not found";
      }
    } catch (err) {
      if (err && err.errors && err.errors.length > 0) {
        throw err.errors[0].message;
      }
      throw err;
    }
  }
}

module.exports = LegoData;
