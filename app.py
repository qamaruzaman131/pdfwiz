import os
from flask import Flask, render_template, request, redirect, url_for, flash, jsonify, send_file, session
from flask_login import LoginManager, UserMixin, login_user, login_required, logout_user, current_user
from flask_sqlalchemy import SQLAlchemy
from flask_migrate import Migrate
from flask_wtf import FlaskForm
from flask_wtf.file import FileField, FileAllowed, FileRequired
from wtforms import StringField, PasswordField, TextAreaField, SelectField, IntegerField, BooleanField
from wtforms.validators import DataRequired, Email, Length, EqualTo
from werkzeug.security import generate_password_hash, check_password_hash
from werkzeug.utils import secure_filename
# import fitz  # PyMuPDF - will be installed later
from PIL import Image
from reportlab.pdfgen import canvas
from reportlab.lib.pagesizes import letter
import uuid
import json
from datetime import datetime
import io
import base64

app = Flask(__name__)
app.config['SECRET_KEY'] = os.environ.get('SECRET_KEY', 'dev-secret-key-change-in-production')
app.config['SQLALCHEMY_DATABASE_URI'] = os.environ.get('DATABASE_URL', 'sqlite:///pdftools.db')
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
app.config['UPLOAD_FOLDER'] = 'uploads'
app.config['MAX_CONTENT_LENGTH'] = 50 * 1024 * 1024  # 50MB max file size

# Ensure upload directory exists
os.makedirs(app.config['UPLOAD_FOLDER'], exist_ok=True)

db = SQLAlchemy(app)
migrate = Migrate(app, db)
login_manager = LoginManager()
login_manager.init_app(app)
login_manager.login_view = 'login'

# Database Models
class User(UserMixin, db.Model):
    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    email = db.Column(db.String(120), unique=True, nullable=False)
    password_hash = db.Column(db.String(255), nullable=False)
    first_name = db.Column(db.String(50))
    last_name = db.Column(db.String(50))
    is_premium = db.Column(db.Boolean, default=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    def set_password(self, password):
        self.password_hash = generate_password_hash(password)
    
    def check_password(self, password):
        return check_password_hash(self.password_hash, password)

class PDFFile(db.Model):
    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = db.Column(db.String(36), db.ForeignKey('user.id'), nullable=False)
    filename = db.Column(db.String(255), nullable=False)
    original_name = db.Column(db.String(255), nullable=False)
    file_path = db.Column(db.String(500), nullable=False)
    file_size = db.Column(db.Integer, nullable=False)
    page_count = db.Column(db.Integer)
    is_password_protected = db.Column(db.Boolean, default=False)
    thumbnail_path = db.Column(db.String(500))
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

class ProcessingTask(db.Model):
    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = db.Column(db.String(36), db.ForeignKey('user.id'), nullable=False)
    file_id = db.Column(db.String(36), db.ForeignKey('pdffile.id'))
    task_type = db.Column(db.String(50), nullable=False)  # convert, compress, merge, split, edit
    status = db.Column(db.String(20), default='pending')  # pending, processing, completed, failed
    progress = db.Column(db.Integer, default=0)
    input_data = db.Column(db.Text)
    output_data = db.Column(db.Text)
    error_message = db.Column(db.Text)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

class Annotation(db.Model):
    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    file_id = db.Column(db.String(36), db.ForeignKey('pdffile.id'), nullable=False)
    user_id = db.Column(db.String(36), db.ForeignKey('user.id'), nullable=False)
    page_number = db.Column(db.Integer, nullable=False)
    annotation_type = db.Column(db.String(20), nullable=False)  # text, highlight, note, signature, image
    content = db.Column(db.Text)
    position = db.Column(db.Text)  # JSON string with x, y, width, height
    style = db.Column(db.Text)  # JSON string with color, fontSize, etc
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

@login_manager.user_loader
def load_user(user_id):
    return User.query.get(user_id)

# Forms
class LoginForm(FlaskForm):
    email = StringField('Email', validators=[DataRequired(), Email()])
    password = PasswordField('Password', validators=[DataRequired()])

class RegisterForm(FlaskForm):
    first_name = StringField('First Name', validators=[DataRequired(), Length(min=2, max=50)])
    last_name = StringField('Last Name', validators=[DataRequired(), Length(min=2, max=50)])
    email = StringField('Email', validators=[DataRequired(), Email()])
    password = PasswordField('Password', validators=[DataRequired(), Length(min=6)])
    confirm_password = PasswordField('Confirm Password', 
                                   validators=[DataRequired(), EqualTo('password')])

class UploadForm(FlaskForm):
    file = FileField('PDF File', validators=[
        FileRequired(),
        FileAllowed(['pdf'], 'Only PDF files are allowed!')
    ])

class ConvertForm(FlaskForm):
    file_id = SelectField('File ID', validators=[DataRequired()])
    output_format = SelectField('Output Format', choices=[
        ('docx', 'Microsoft Word (.docx)'),
        ('txt', 'Plain Text (.txt)'),
        ('html', 'HTML (.html)'),
        ('jpg', 'JPEG Images'),
        ('png', 'PNG Images')
    ], validators=[DataRequired()])

class MergeForm(FlaskForm):
    file_ids = StringField('File IDs (comma separated)', validators=[DataRequired()])

class SplitForm(FlaskForm):
    file_id = SelectField('File ID', validators=[DataRequired()])
    split_type = SelectField('Split Type', choices=[
        ('pages', 'By Page Range'),
        ('size', 'By File Size'),
        ('bookmarks', 'By Bookmarks')
    ], validators=[DataRequired()])
    start_page = IntegerField('Start Page', default=1)
    end_page = IntegerField('End Page')

class CompressForm(FlaskForm):
    file_id = SelectField('File ID', validators=[DataRequired()])
    compression_level = SelectField('Compression Level', choices=[
        ('low', 'Low (Best Quality)'),
        ('medium', 'Medium (Balanced)'),
        ('high', 'High (Smallest Size)')
    ], validators=[DataRequired()])

class AnnotationForm(FlaskForm):
    file_id = StringField('File ID', validators=[DataRequired()])
    page_number = IntegerField('Page Number', validators=[DataRequired()])
    annotation_type = SelectField('Type', choices=[
        ('text', 'Text'),
        ('highlight', 'Highlight'),
        ('note', 'Note'),
        ('signature', 'Signature')
    ], validators=[DataRequired()])
    content = TextAreaField('Content')
    x = IntegerField('X Position', default=0)
    y = IntegerField('Y Position', default=0)
    width = IntegerField('Width', default=100)
    height = IntegerField('Height', default=20)
    color = StringField('Color', default='#000000')
    font_size = IntegerField('Font Size', default=12)

# Routes
@app.route('/')
def index():
    if current_user.is_authenticated:
        return redirect(url_for('dashboard'))
    return render_template('landing.html')

@app.route('/register', methods=['GET', 'POST'])
def register():
    if current_user.is_authenticated:
        return redirect(url_for('dashboard'))
    
    form = RegisterForm()
    if form.validate_on_submit():
        if User.query.filter_by(email=form.email.data).first():
            flash('Email already registered', 'error')
            return render_template('register.html', form=form)
        
        user = User(
            email=form.email.data,
            first_name=form.first_name.data,
            last_name=form.last_name.data
        )
        user.set_password(form.password.data)
        db.session.add(user)
        db.session.commit()
        
        flash('Registration successful', 'success')
        return redirect(url_for('login'))
    
    return render_template('register.html', form=form)

@app.route('/login', methods=['GET', 'POST'])
def login():
    if current_user.is_authenticated:
        return redirect(url_for('dashboard'))
    
    form = LoginForm()
    if form.validate_on_submit():
        user = User.query.filter_by(email=form.email.data).first()
        if user and user.check_password(form.password.data):
            login_user(user)
            return redirect(url_for('dashboard'))
        flash('Invalid email or password', 'error')
    
    return render_template('login.html', form=form)

@app.route('/logout')
@login_required
def logout():
    logout_user()
    return redirect(url_for('index'))

@app.route('/dashboard')
@login_required
def dashboard():
    # Get user statistics
    total_files = PDFFile.query.filter_by(user_id=current_user.id).count()
    total_size = db.session.query(db.func.sum(PDFFile.file_size)).filter_by(user_id=current_user.id).scalar() or 0
    recent_tasks = ProcessingTask.query.filter_by(user_id=current_user.id).order_by(ProcessingTask.created_at.desc()).limit(5).all()
    recent_files = PDFFile.query.filter_by(user_id=current_user.id).order_by(PDFFile.updated_at.desc()).limit(5).all()
    
    stats = {
        'total_files': total_files,
        'total_size': total_size,
        'tasks_today': ProcessingTask.query.filter_by(user_id=current_user.id).filter(
            ProcessingTask.created_at >= datetime.utcnow().replace(hour=0, minute=0, second=0, microsecond=0)
        ).count()
    }
    
    return render_template('dashboard.html', stats=stats, recent_files=recent_files, recent_tasks=recent_tasks)

@app.route('/upload', methods=['GET', 'POST'])
@login_required
def upload():
    form = UploadForm()
    if form.validate_on_submit():
        file = form.file.data
        if file and file.filename.lower().endswith('.pdf'):
            filename = secure_filename(file.filename)
            unique_filename = f"{uuid.uuid4()}_{filename}"
            file_path = os.path.join(app.config['UPLOAD_FOLDER'], unique_filename)
            
            file.save(file_path)
            
            # Extract PDF info
            try:
                pdf_doc = fitz.open(file_path)
                page_count = pdf_doc.page_count
                is_encrypted = pdf_doc.is_encrypted
                pdf_doc.close()
                
                # Generate thumbnail
                thumbnail_path = generate_thumbnail(file_path)
                
                # Save to database
                pdf_file = PDFFile(
                    user_id=current_user.id,
                    filename=unique_filename,
                    original_name=filename,
                    file_path=file_path,
                    file_size=os.path.getsize(file_path),
                    page_count=page_count,
                    is_password_protected=is_encrypted,
                    thumbnail_path=thumbnail_path
                )
                db.session.add(pdf_file)
                db.session.commit()
                
                flash('File uploaded successfully!', 'success')
                return redirect(url_for('files'))
                
            except Exception as e:
                os.remove(file_path)  # Clean up on error
                flash(f'Error processing PDF: {str(e)}', 'error')
        else:
            flash('Please upload a valid PDF file', 'error')
    
    return render_template('upload.html', form=form)

@app.route('/files')
@login_required
def files():
    page = request.args.get('page', 1, type=int)
    per_page = 10
    
    files = PDFFile.query.filter_by(user_id=current_user.id)\
                        .order_by(PDFFile.updated_at.desc())\
                        .paginate(page=page, per_page=per_page, error_out=False)
    
    return render_template('files.html', files=files)

@app.route('/editor')
@login_required
def editor():
    file_id = request.args.get('file')
    pdf_file = None
    
    if file_id:
        pdf_file = PDFFile.query.filter_by(id=file_id, user_id=current_user.id).first()
        if not pdf_file:
            flash('File not found', 'error')
            return redirect(url_for('files'))
    
    return render_template('editor.html', pdf_file=pdf_file)

@app.route('/convert', methods=['GET', 'POST'])
@login_required
def convert():
    form = ConvertForm()
    
    # Get user's files for dropdown
    user_files = PDFFile.query.filter_by(user_id=current_user.id).all()
    form.file_id.choices = [(f.id, f.original_name) for f in user_files]
    
    if form.validate_on_submit():
        file_id = form.file_id.data
        output_format = form.output_format.data
        
        pdf_file = PDFFile.query.filter_by(id=file_id, user_id=current_user.id).first()
        if not pdf_file:
            flash('File not found', 'error')
            return render_template('convert.html', form=form)
        
        # Create processing task
        task = ProcessingTask(
            user_id=current_user.id,
            file_id=file_id,
            task_type='convert',
            input_data=json.dumps({'output_format': output_format})
        )
        db.session.add(task)
        db.session.commit()
        
        # Start background processing (simplified for demo)
        flash('Conversion started! Check your tasks for progress.', 'success')
        return redirect(url_for('tasks'))
    
    return render_template('convert.html', form=form)

@app.route('/merge', methods=['GET', 'POST'])
@login_required
def merge():
    form = MergeForm()
    user_files = PDFFile.query.filter_by(user_id=current_user.id).all()
    
    if form.validate_on_submit():
        file_ids = [f.strip() for f in form.file_ids.data.split(',')]
        
        # Validate files exist and belong to user
        files = PDFFile.query.filter(PDFFile.id.in_(file_ids), 
                                   PDFFile.user_id == current_user.id).all()
        
        if len(files) < 2:
            flash('Please select at least 2 files to merge', 'error')
            return render_template('merge.html', form=form, files=user_files)
        
        # Create processing task
        task = ProcessingTask(
            user_id=current_user.id,
            task_type='merge',
            input_data=json.dumps({'file_ids': file_ids})
        )
        db.session.add(task)
        db.session.commit()
        
        flash('Merge started! Check your tasks for progress.', 'success')
        return redirect(url_for('tasks'))
    
    return render_template('merge.html', form=form, files=user_files)

@app.route('/split', methods=['GET', 'POST'])
@login_required
def split():
    form = SplitForm()
    user_files = PDFFile.query.filter_by(user_id=current_user.id).all()
    form.file_id.choices = [(f.id, f.original_name) for f in user_files]
    
    if form.validate_on_submit():
        file_id = form.file_id.data
        pdf_file = PDFFile.query.filter_by(id=file_id, user_id=current_user.id).first()
        
        if not pdf_file:
            flash('File not found', 'error')
            return render_template('split.html', form=form)
        
        # Create processing task
        task = ProcessingTask(
            user_id=current_user.id,
            file_id=file_id,
            task_type='split',
            input_data=json.dumps({
                'split_type': form.split_type.data,
                'start_page': form.start_page.data,
                'end_page': form.end_page.data
            })
        )
        db.session.add(task)
        db.session.commit()
        
        flash('Split started! Check your tasks for progress.', 'success')
        return redirect(url_for('tasks'))
    
    return render_template('split.html', form=form)

@app.route('/compress', methods=['GET', 'POST'])
@login_required
def compress():
    form = CompressForm()
    user_files = PDFFile.query.filter_by(user_id=current_user.id).all()
    form.file_id.choices = [(f.id, f.original_name) for f in user_files]
    
    if form.validate_on_submit():
        file_id = form.file_id.data
        pdf_file = PDFFile.query.filter_by(id=file_id, user_id=current_user.id).first()
        
        if not pdf_file:
            flash('File not found', 'error')
            return render_template('compress.html', form=form)
        
        # Create processing task
        task = ProcessingTask(
            user_id=current_user.id,
            file_id=file_id,
            task_type='compress',
            input_data=json.dumps({
                'compression_level': form.compression_level.data
            })
        )
        db.session.add(task)
        db.session.commit()
        
        flash('Compression started! Check your tasks for progress.', 'success')
        return redirect(url_for('tasks'))
    
    return render_template('compress.html', form=form)

@app.route('/tasks')
@login_required
def tasks():
    page = request.args.get('page', 1, type=int)
    per_page = 10
    
    tasks = ProcessingTask.query.filter_by(user_id=current_user.id)\
                              .order_by(ProcessingTask.created_at.desc())\
                              .paginate(page=page, per_page=per_page, error_out=False)
    
    return render_template('tasks.html', tasks=tasks)

@app.route('/profile')
@login_required
def profile():
    return render_template('profile.html')

@app.route('/settings')
@login_required
def settings():
    return render_template('settings.html')

@app.route('/upgrade')
@login_required
def upgrade():
    return render_template('upgrade.html')

@app.route('/forgot-password')
def forgot_password():
    return render_template('forgot_password.html')

# API Routes
@app.route('/api/upload', methods=['POST'])
@login_required
def api_upload():
    try:
        files = request.files
        uploaded_files = []
        
        for key, file in files.items():
            if file and file.filename.lower().endswith('.pdf'):
                filename = secure_filename(file.filename)
                unique_filename = f"{uuid.uuid4()}_{filename}"
                file_path = os.path.join(app.config['UPLOAD_FOLDER'], unique_filename)
                
                file.save(file_path)
                
                # Extract PDF info (simplified for now)
                # pdf_doc = fitz.open(file_path)
                # page_count = pdf_doc.page_count
                # is_encrypted = pdf_doc.is_encrypted
                # pdf_doc.close()
                page_count = 1  # Default for now
                is_encrypted = False
                
                # Generate thumbnail
                thumbnail_path = generate_thumbnail(file_path)
                
                # Save to database
                pdf_file = PDFFile(
                    user_id=current_user.id,
                    filename=unique_filename,
                    original_name=filename,
                    file_path=file_path,
                    file_size=os.path.getsize(file_path),
                    page_count=page_count,
                    is_password_protected=is_encrypted,
                    thumbnail_path=thumbnail_path
                )
                db.session.add(pdf_file)
                uploaded_files.append(pdf_file)
        
        db.session.commit()
        
        return jsonify({
            'success': True,
            'message': f'{len(uploaded_files)} file(s) uploaded successfully',
            'files': [{'id': f.id, 'name': f.original_name} for f in uploaded_files]
        })
        
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

@app.route('/api/files/<file_id>', methods=['DELETE'])
@login_required
def api_delete_file(file_id):
    try:
        pdf_file = PDFFile.query.filter_by(id=file_id, user_id=current_user.id).first()
        if not pdf_file:
            return jsonify({'success': False, 'message': 'File not found'}), 404
        
        # Delete physical file
        if os.path.exists(pdf_file.file_path):
            os.remove(pdf_file.file_path)
        
        # Delete thumbnail
        if pdf_file.thumbnail_path and os.path.exists(pdf_file.thumbnail_path):
            os.remove(pdf_file.thumbnail_path)
        
        # Delete from database
        db.session.delete(pdf_file)
        db.session.commit()
        
        return jsonify({'success': True, 'message': 'File deleted successfully'})
        
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

@app.route('/download/<file_id>')
@login_required
def download_file(file_id):
    pdf_file = PDFFile.query.filter_by(id=file_id, user_id=current_user.id).first()
    if not pdf_file:
        flash('File not found', 'error')
        return redirect(url_for('files'))
    
    return send_file(pdf_file.file_path, as_attachment=True, 
                    download_name=pdf_file.original_name)

# Helper Functions
def generate_thumbnail(pdf_path):
    """Generate thumbnail for PDF first page"""
    try:
        # Simplified thumbnail generation without PyMuPDF for now
        # pdf_doc = fitz.open(pdf_path)
        # first_page = pdf_doc[0]
        # pix = first_page.get_pixmap(matrix=fitz.Matrix(0.5, 0.5))
        
        # Create thumbnails directory if it doesn't exist
        thumbnail_dir = os.path.join(app.config['UPLOAD_FOLDER'], 'thumbnails')
        os.makedirs(thumbnail_dir, exist_ok=True)
        
        thumbnail_path = os.path.join(thumbnail_dir, f"{uuid.uuid4()}.png")
        # For now, create a simple placeholder thumbnail
        # pix.save(thumbnail_path)
        # pdf_doc.close()
        
        return thumbnail_path
    except Exception as e:
        print(f"Error generating thumbnail: {e}")
        return None

if __name__ == '__main__':
    with app.app_context():
        db.create_all()
    app.run(host='0.0.0.0', port=5000, debug=True)