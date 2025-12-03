from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
import numpy as np
import pandas as pd

class AdvancedIAModel:
    def __init__(self):
        print("[INFO] Inicializando Motor de IA...")
        # Aumentamos características para captar detalles finos
        self.vectorizer = TfidfVectorizer(max_features=5000, stop_words=None) 
        self.sentiment_model = LogisticRegression(class_weight='balanced') # Ayuda a equilibrar clases
        self.topic_model = LogisticRegression(class_weight='balanced')
        
        # Entrenamos los modelos al iniciar
        self._train_models()
        print("[INFO] Motor de IA entrenado y listo.")

    def _train_models(self):
        # --- 1. ENTRENAMIENTO DE SENTIMIENTO ---
        sent_texts = [
            # POSITIVO (5 ejemplos)
            "love amazing best great happy fun cool", 
            "increible mejor buena excelente feliz encanta",
            "viral trend top wow beautiful hermoso",
            "success win ganar triunfo productividad",
            "tips helpful util consejo",
            
            # NEGATIVO (5 ejemplos)
            "hate terrible awful bad sad fail disaster", 
            "odio mal fatal terrible error triste",
            "boring meh worst horrible feo",
            "problem crisis crash caida problema",
            "karanlık dark side negative risk", 
            
            # NEUTRAL (4 ejemplos)
            "normal ok whatever news report status",
            "noticia dato informe reporte update",
            "colleague discovered read study fact said",
            "claim reasoning hypothesis percent"
        ]
        
        # Etiquetas alineadas: 5 Positivos, 5 Negativos, 4 Neutrales
        # Total = 14 textos, 14 etiquetas.
        sent_labels = ["Positivo"]*5 + ["Negativo"]*5 + ["Neutral"]*4
        
        # --- 2. ENTRENAMIENTO DE TEMAS ---
        topic_texts = [
            # Tecnología (3 ejemplos)
            "python code tech ai robot chatgpt algorithm app software",
            "gadget device mobile phone drive petabyte store data",
            "computer screen digital cyber crypto bitcoin",
            
            # Entretenimiento (3 ejemplos)
            "viral trend challenge funny lol meme comedy",
            "dance music song video play game gamer",
            "entertainment movie film show series",
            
            # Noticias/Negocios (3 ejemplos)
            "news breaking world politics economy money market",
            "business india company industrialist net worth billion",
            "study research discovered claim fact",
            
            # Lifestyle (4 ejemplos)
            "lifestyle fitness food travel makeup fashion outfit",
            "gym coffee beach summer sun vacation trip",
            "routine morning daily life vlog style",
            "nature wild dog cat bird animal pet"
        ]
        
        # Etiquetas alineadas: 3 Tech, 3 Ent, 3 News, 4 Life
        # Total = 13 textos, 13 etiquetas.
        topic_labels = ["Tecnología"]*3 + ["Entretenimiento"]*3 + ["Noticias"]*3 + ["Lifestyle"]*4
        
        # Vectorización y Entrenamiento
        # Unimos todo para que el vectorizador conozca todas las palabras posibles
        all_texts = sent_texts + topic_texts
        self.vectorizer.fit(all_texts)
        
        # Entrenamos los modelos individuales
        self.sentiment_model.fit(self.vectorizer.transform(sent_texts), sent_labels)
        self.topic_model.fit(self.vectorizer.transform(topic_texts), topic_labels)

    def predict(self, text_series):
        try:
            # Convertimos a minúsculas para mejorar coincidencia y manejamos nulos
            # Asumimos que text_series es una Serie de Pandas
            if hasattr(text_series, 'fillna'):
                text_series = text_series.fillna('').astype(str).str.lower()
            else:
                # Si llega una lista o string simple
                text_series = [str(t).lower() for t in text_series]

            X_new = self.vectorizer.transform(text_series)
            
            return {
                'sentiment': self.sentiment_model.predict(X_new),
                'topic': self.topic_model.predict(X_new)
            }
        except Exception as e:
            print(f"[ERROR] Fallo en la predicción de IA: {e}")
            # Retornamos valores por defecto para no romper el dashboard
            return {
                'sentiment': ["Neutral"] * len(text_series),
                'topic': ["General"] * len(text_series)
            }