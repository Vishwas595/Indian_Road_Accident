from flask import Flask, render_template, jsonify
import pandas as pd

app = Flask(__name__)

# --- CACHE DATA IN RAM FOR INSTANT LOADING ---
try:
    # Use the ORIGINAL file for real ages (18-70)
    df = pd.read_csv('accident_prediction_india.csv')
    
    # Fill empty values so they don't cause JSON errors
    df['Traffic Control Presence'] = df['Traffic Control Presence'].fillna('None')
    df['Driver License Status'] = df['Driver License Status'].fillna('Unknown')
    
    # Calculate Hour from Time string
    df['Hour'] = pd.to_datetime(df['Time of Day'], format='%H:%M', errors='coerce').dt.hour.fillna(0).astype(int)
    
    # Convert to list of dicts once
    DATA_CACHE = df.to_dict(orient='records')
    print(f"✅ Dashboard Data Ready: {len(DATA_CACHE)} records.")
except Exception as e:
    print(f"❌ critical Error: {e}")
    DATA_CACHE = []

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/data')
def get_data():
    return jsonify(DATA_CACHE)

if __name__ == '__main__':
    app.run(debug=True, port=5000)