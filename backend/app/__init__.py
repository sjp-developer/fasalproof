from pathlib import Path
from flask import Flask, jsonify
from flask_cors import CORS
from werkzeug.exceptions import HTTPException
from app.config import Config
from app.models import db
from app.routes.auth_routes import auth_bp, users_bp
from app.routes.evidence_routes import evidence_bp
from app.routes.misc_routes import dashboard_bp, health_bp, voice_bp
from app.routes.reports_routes import reports_bp
from app.services.seed_service import seed_demo_data


def create_app(test_config: dict | None = None) -> Flask:
    app = Flask(__name__)
    app.config.from_object(Config)

    if test_config:
        app.config.update(test_config)

    Path(app.config["UPLOAD_FOLDER"]).mkdir(parents=True, exist_ok=True)

    CORS(
        app,
        resources={r"/api/*": {"origins": app.config["CORS_ORIGINS"]}},
        supports_credentials=False,
    )

    db.init_app(app)

    app.register_blueprint(auth_bp)
    app.register_blueprint(users_bp)
    app.register_blueprint(reports_bp)
    app.register_blueprint(evidence_bp)
    app.register_blueprint(voice_bp)
    app.register_blueprint(dashboard_bp)
    app.register_blueprint(health_bp)

    @app.errorhandler(HTTPException)
    def handle_http_exception(err: HTTPException):
        return (
            jsonify(
                {
                    "error": err.description or "Request error",
                    "code": (err.name or "HTTP_ERROR").upper().replace(" ", "_"),
                }
            ),
            err.code or 500,
        )

    @app.errorhandler(Exception)
    def handle_unexpected_exception(err: Exception):
        app.logger.exception("Unhandled server exception: %s", err)
        return (
            jsonify(
                {
                    "error": "An unexpected server error occurred.",
                    "code": "INTERNAL_SERVER_ERROR",
                }
            ),
            500,
        )

    with app.app_context():
        db.create_all()
        if not app.config.get("SKIP_SEED"):
            seed_demo_data(
                upload_folder=app.config["UPLOAD_FOLDER"],
                seed_assets_folder=app.config["SEED_ASSETS_FOLDER"],
            )

    return app
