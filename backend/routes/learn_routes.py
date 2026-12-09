from datetime import datetime

from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity

from database import db
from models.lesson_progress import LessonProgress

learn_bp = Blueprint('learn', __name__)


@learn_bp.route('/progress', methods=['GET'])
@jwt_required()
def get_progress():
    user_id = int(get_jwt_identity())
    rows = LessonProgress.query.filter_by(user_id=user_id).all()
    return jsonify({
        r.lesson_id: {
            "quiz_score": r.quiz_score,
            "quiz_total": r.quiz_total,
            "completed_at": r.completed_at.strftime("%Y-%m-%d %H:%M:%S") if r.completed_at else None,
        } for r in rows
    })


@learn_bp.route('/progress', methods=['POST'])
@jwt_required()
def save_progress():
    user_id = int(get_jwt_identity())
    data = request.get_json(silent=True) or {}
    lesson_id = str(data.get('lesson_id') or '').strip()[:60]
    if not lesson_id:
        return jsonify({"message": "lesson_id is required"}), 400
    try:
        score = max(0, int(data.get('quiz_score') or 0))
        total = max(0, int(data.get('quiz_total') or 0))
    except (TypeError, ValueError):
        return jsonify({"message": "Quiz score must be a number"}), 400

    row = LessonProgress.query.filter_by(user_id=user_id, lesson_id=lesson_id).first()
    if row:
        # Keep the best attempt.
        if score >= row.quiz_score:
            row.quiz_score, row.quiz_total = score, total
        row.completed_at = datetime.utcnow()
    else:
        db.session.add(LessonProgress(user_id=user_id, lesson_id=lesson_id,
                                      quiz_score=score, quiz_total=total))
    db.session.commit()
    return jsonify({"message": "Progress saved"})
