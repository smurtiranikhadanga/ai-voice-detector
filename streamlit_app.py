import io
import os
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
import streamlit as st

from model import analyze_audio


def create_demo_dataset():
    dates = pd.date_range(end=pd.Timestamp.today(), periods=14)
    fake_counts = np.random.randint(15, 40, size=len(dates))
    real_counts = np.random.randint(55, 95, size=len(dates))
    accuracy = np.clip(90 + np.random.randn(len(dates)) * 2, 84, 99)

    return pd.DataFrame({
        'date': dates,
        'fakeDetections': fake_counts,
        'realDetections': real_counts,
        'accuracy': accuracy,
    })


def render_charts(df):
    st.subheader('Detection Volume')
    st.line_chart(df.set_index('date')[['fakeDetections', 'realDetections']])

    st.subheader('Average Accuracy')
    st.area_chart(df.set_index('date')['accuracy'])

    fig, ax = plt.subplots(figsize=(5, 5))
    labels = ['Fake', 'Real']
    values = [int(df['fakeDetections'].sum()), int(df['realDetections'].sum())]
    colors = ['#ff006e', '#00ff88']
    ax.pie(values, labels=labels, autopct='%1.1f%%', colors=colors, startangle=140)
    ax.set_title('Overall Detection Distribution')
    st.pyplot(fig)


def analyze_uploaded_audio(uploaded_file):
    if uploaded_file is None:
        return None

    with io.BytesIO(uploaded_file.read()) as audio_buffer:
        audio_buffer.seek(0)
        temp_path = 'streamlit_upload.wav'
        with open(temp_path, 'wb') as handle:
            handle.write(audio_buffer.read())

    result = analyze_audio(temp_path)
    os.remove(temp_path)
    return result


def main():
    st.set_page_config(page_title='Voice AI Analytics', layout='wide')
    st.title('Voice AI Detection Studio')
    st.write('Interactive Streamlit dashboard for AI voice analysis, audio processing, and detection visualization.')

    df = create_demo_dataset()
    col1, col2 = st.columns([2, 1])

    with col1:
        render_charts(df)

    with col2:
        st.subheader('Model Summary')
        st.markdown('- Uses `librosa` for audio feature extraction')
        st.markdown('- Supports TensorFlow and PyTorch inference layers')
        st.markdown('- Demonstrates ASVspoof / FakeAVCeleb style analytics')

        audio_file = st.file_uploader('Upload a sample audio file', type=['wav', 'mp3', 'ogg', 'flac', 'm4a'])
        if audio_file is not None:
            result = analyze_uploaded_audio(audio_file)
            if result:
                st.success(f"Result: {result['result'].upper()}")
                st.write('Confidence:', f"{result['confidence']}%")
                st.write('Engine:', result['engine'])
                st.write('Threat level:', result['threat'])

                st.progress(result['confidence'] / 100)

    st.markdown('---')
    st.subheader('Example Dataset Notes')
    st.write('This dashboard simulates a dataset structure similar to ASVspoof and FakeAVCeleb for visualization and model development.')


if __name__ == '__main__':
    main()
