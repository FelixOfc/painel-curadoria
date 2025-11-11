# app.py
from flask import Flask, render_template, request, jsonify
import sqlite3

app = Flask(__name__)
DB = "curadoria.db"

def get_db_conn():
    conn = sqlite3.connect(DB)
    conn.row_factory = sqlite3.Row
    return conn

@app.route("/")
def index():
    return render_template("index.html")

@app.route("/api/examples", methods=["GET"])
def api_get_examples():
    conn = get_db_conn()
    cur = conn.cursor()
    cur.execute("SELECT * FROM examples ORDER BY created_at DESC LIMIT 200")
    rows = [dict(r) for r in cur.fetchall()]
    conn.close()
    return jsonify(rows)

@app.route("/api/examples", methods=["POST"])
def api_add_example():
    data = request.get_json()
    q = data.get("question", "").strip()
    a = data.get("answer", "").strip()
    if not q or not a:
        return jsonify({"error":"question and answer required"}), 400
    conn = get_db_conn()
    cur = conn.cursor()
    cur.execute("INSERT INTO examples (question, answer) VALUES (?, ?)", (q, a))
    conn.commit()
    new_id = cur.lastrowid
    conn.close()
    return jsonify({"id": new_id}), 201

@app.route("/api/examples/<int:ex_id>", methods=["PATCH"])
def api_patch_example(ex_id):
    data = request.get_json()
    label = data.get("label")
    note = data.get("note", "")
    conn = get_db_conn()
    cur = conn.cursor()
    cur.execute("UPDATE examples SET label = ?, note = ? WHERE id = ?", (label, note, ex_id))
    conn.commit()
    conn.close()
    return jsonify({"ok": True})

@app.route("/api/stats", methods=["GET"])
def api_stats():
    conn = get_db_conn()
    cur = conn.cursor()
    cur.execute("SELECT COUNT(*) as total FROM examples")
    total = cur.fetchone()["total"]
    cur.execute("SELECT label, COUNT(*) as cnt FROM examples GROUP BY label")
    groups = {row["label"]: row["cnt"] for row in cur.fetchall()}
    conn.close()
    return jsonify({
        "total": total,
        "unlabeled": groups.get(0, 0),
        "correct": groups.get(1, 0),
        "partial": groups.get(2, 0),
        "wrong": groups.get(3, 0)
    })

if __name__ == "__main__":
    app.run(debug=True)
