# backend/db.py
import json
from datetime import datetime
from flask_sqlalchemy import SQLAlchemy
from sqlalchemy import event
from sqlalchemy.engine import Engine

db = SQLAlchemy()

# Enforce FK in SQLite
@event.listens_for(Engine, "connect")
def _set_sqlite_pragma(dbapi_conn, conn_record):
    cursor = dbapi_conn.cursor()
    cursor.execute("PRAGMA foreign_keys=ON")
    cursor.close()

class Character(db.Model):
    __tablename__ = "characters"
    id = db.Column(db.String, primary_key=True)
    name_en = db.Column(db.String, nullable=False)
    default_image = db.Column(db.Text, nullable=True)
    images_json = db.Column(db.Text, nullable=True)   # store as JSON string
    power = db.Column(db.Integer, default=50)
    matches_won = db.Column(db.Integer, default=0)
    matches_lost = db.Column(db.Integer, default=0)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            "id": self.id,
            "nameEn": self.name_en,
            "defaultImage": self.default_image,
            "images": json.loads(self.images_json) if self.images_json else [],
            "power": self.power,
            "matchesWon": self.matches_won,
            "matchesLost": self.matches_lost,
            "createdAt": self.created_at.isoformat()
        }

class Match(db.Model):
    __tablename__ = "matches"
    id = db.Column(db.String, primary_key=True)
    name = db.Column(db.String, nullable=False)
    type = db.Column(db.String, nullable=True)
    wrestler_ids_json = db.Column(db.Text, nullable=False)  # JSON array of character ids
    winner_id = db.Column(db.String, db.ForeignKey("characters.id"), nullable=True)
    log_json = db.Column(db.Text, nullable=True)            # JSON array of {id, turn, text, isHighlight}
    story = db.Column(db.Text, nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    comments = db.relationship("Comment", backref="match", cascade="all, delete-orphan")

    def to_dict(self):
        return {
            "id": self.id,
            "name": self.name,
            "type": self.type,
            "wrestlerIds": json.loads(self.wrestler_ids_json) if self.wrestler_ids_json else [],
            "winnerId": self.winner_id,
            "log": json.loads(self.log_json) if self.log_json else [],
            "story": self.story or "",
            "comments": [c.to_dict() for c in self.comments],
            "createdAt": self.created_at.isoformat()
        }

class Comment(db.Model):
    __tablename__ = "comments"
    id = db.Column(db.String, primary_key=True)
    match_id = db.Column(db.String, db.ForeignKey("matches.id"), nullable=False)
    author = db.Column(db.String, nullable=False)
    text = db.Column(db.Text, nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            "id": self.id,
            "author": self.author,
            "text": self.text,
            "createdAt": self.created_at.isoformat()
        }
