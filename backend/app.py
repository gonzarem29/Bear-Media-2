from flask import Flask, jsonify
from flask_cors import CORS
import pandas as pd
import numpy as np
import os
from datetime import datetime, timedelta
from ia_module import AdvancedIAModel

app = Flask(__name__)
CORS(app)

ai_model = AdvancedIAModel()

INSTA_MOCK_TEXTS = [
    "Increíble atardecer en la ciudad 🌇 #photooftheday",
    "Nuevo reel con tips de productividad 🚀 #motivation",
    "Café de especialidad y buena compañía ☕ #lifestyle",
    "Outfit de verano disponible en tienda ✨ #fashion",
    "Rutina de gimnasio completa 💪 #fitness",
    "Un recuerdo de mi último viaje ✈️ #travel",
    "Review de este nuevo gadget tecnológico 📱 #tech"
]

def generate_random_dates(n):
    # Generamos fechas recientes (últimos 30-60 días) para que aparezcan en el dashboard
    start_date = datetime.now() - timedelta(days=60)
    return [start_date + timedelta(days=np.random.randint(0, 60)) for _ in range(n)]

def load_and_normalize_data():
    all_data = []
    base_dir = os.path.dirname(os.path.abspath(__file__))
    data_dir = os.path.join(base_dir, 'data')

    if not os.path.exists(data_dir):
        return pd.DataFrame()

    print(f"[DEBUG] Archivos en data: {os.listdir(data_dir)}")

    # 1. TIKTOK
    try:
        csv_path = os.path.join(data_dir, 'tiktok_data.csv')
        if os.path.exists(csv_path):
            df_tk = pd.read_csv(csv_path)
            df_tk = df_tk.rename(columns={'video_transcription_text': 'text', 'video_like_count': 'likes', 'video_view_count': 'views'})
            df_tk['date'] = pd.to_datetime(generate_random_dates(len(df_tk)))
            df_tk['network'] = 'TikTok'
            
            cols = ['network', 'text', 'likes', 'views', 'date']
            for col in cols:
                if col not in df_tk.columns: df_tk[col] = 0
            all_data.append(df_tk[cols])
            print(f"[OK] TikTok: {len(df_tk)} filas")
    except Exception as e: print(f"[ERROR] TikTok: {e}")

    # 2. INSTAGRAM
    try:
        csv_path = os.path.join(data_dir, 'instagram_data.csv')
        if os.path.exists(csv_path):
            df_ig = pd.read_csv(csv_path)
            df_ig['text'] = np.random.choice(INSTA_MOCK_TEXTS, size=len(df_ig))
            df_ig = df_ig.rename(columns={'likes': 'likes', 'impressions': 'views', 'upload_date': 'date'})
            df_ig['network'] = 'Instagram'
            df_ig['date'] = pd.to_datetime(generate_random_dates(len(df_ig))) # Forzamos fechas recientes
            if 'views' not in df_ig.columns: df_ig['views'] = df_ig['likes'] * 1.5
            all_data.append(df_ig[['network', 'text', 'likes', 'views', 'date']])
            print(f"[OK] Instagram: {len(df_ig)} filas")
    except Exception as e: print(f"[ERROR] Instagram: {e}")

    # 3. TWITTER (twitter_dataset.csv)
    try:
        csv_path = os.path.join(data_dir, 'twitter_dataset.csv')
        if os.path.exists(csv_path):
            try: df_tw = pd.read_csv(csv_path, encoding='utf-8')
            except: df_tw = pd.read_csv(csv_path, encoding='latin-1')
            
            df_tw.columns = [c.strip().lower() for c in df_tw.columns]
            df_tw = df_tw.rename(columns={'timestamp': 'date'})
            
            # REJUVENECER FECHAS (CRÍTICO PARA QUE SALGAN)
            print("[INFO] Actualizando fechas de Twitter a 2025...")
            df_tw['date'] = pd.to_datetime(generate_random_dates(len(df_tw)))
            
            if 'retweets' not in df_tw.columns: df_tw['retweets'] = 0
            if 'likes' not in df_tw.columns: df_tw['likes'] = 0
            
            df_tw['likes'] = pd.to_numeric(df_tw['likes'], errors='coerce').fillna(0).astype(int)
            df_tw['retweets'] = pd.to_numeric(df_tw['retweets'], errors='coerce').fillna(0).astype(int)
            
            engagement = df_tw['likes'] + df_tw['retweets']
            multiplier = np.random.randint(1000, 5000, size=len(df_tw))
            df_tw['views'] = (engagement * multiplier)
            
            mask_zero = df_tw['views'] == 0
            if mask_zero.any():
                df_tw.loc[mask_zero, 'views'] = np.random.randint(5000, 50000, size=mask_zero.sum())
            
            df_tw['network'] = 'Twitter'
            all_data.append(df_tw[['network', 'text', 'likes', 'views', 'date']])
            print(f"[OK] Twitter: {len(df_tw)} filas cargadas.")
    except Exception as e: print(f"[ERROR] Twitter: {e}")

    if not all_data: return pd.DataFrame()
    
    master_df = pd.concat(all_data, ignore_index=True)
    master_df['views'] = master_df['views'].fillna(0).astype(int)
    master_df['likes'] = master_df['likes'].fillna(0).astype(int)
    master_df['text'] = master_df['text'].fillna('Contenido no disponible').astype(str)
    master_df['date_str'] = master_df['date'].dt.strftime('%Y-%m-%d')
    
    return master_df

@app.route('/api/dashboard-data', methods=['GET'])
def get_dashboard_data():
    df = load_and_normalize_data()
    if df.empty: return jsonify({"error": "No data loaded"}), 500

    # --- MUESTREO AUMENTADO PARA IA ---
    # Aumentamos a 3000 para tener más variedad en el feed final
    sample_size = min(3000, len(df))
    df_sample = df.sample(n=sample_size, random_state=42).copy()
    
    preds = ai_model.predict(df_sample['text'])
    df_sample['sentiment'] = preds['sentiment']
    df_sample['topic'] = preds['topic']

    # KPIs
    total_views = int(df['views'].sum())
    total_likes = int(df['likes'].sum())
    avg_engagement = float((total_likes / total_views * 100)) if total_views > 0 else 0
    
    all_hashtags = pd.Series(' '.join(df_sample['text']).split()).str.extract(r'(#\w+)')[0].dropna()
    top_hashtag = all_hashtags.mode()[0] if not all_hashtags.empty else "#tendencia"

    # Gráficos
    stats_by_network = df.groupby('network')[['views', 'likes']].sum().reset_index().sort_values('views', ascending=False)
    stats_by_network_topic = df_sample.groupby(['network', 'topic'])[['views']].sum().reset_index()

    charts_data = {
        "by_network": stats_by_network.to_dict(orient='records'),
        "breakdown": stats_by_network_topic.to_dict(orient='records')
    }

    # --- FEED MÁS GRANDE Y EQUILIBRADO ---
    # Devolvemos 200 items en lugar de 30 o 50
    # Ordenamos por fecha para que salgan los más "recientes"
    feed_data = df_sample.sort_values('date', ascending=False).head(200).to_dict(orient='records')

    response = {
        "overview": {
            "total_views": total_views,
            "avg_engagement": round(avg_engagement, 2),
            "top_hashtag": top_hashtag
        },
        "feed": feed_data, # Ahora enviamos 200 posts
        "charts": charts_data
    }
    
    return jsonify(response)

if __name__ == '__main__':
    app.run(debug=True, port=5000)