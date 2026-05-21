import argparse
from model import load_dataset, train_classifier, save_model


def main():
    parser = argparse.ArgumentParser(description='Train the AI Voice Detector model from a labeled dataset.')
    parser.add_argument('--metadata', required=True, help='Path to dataset metadata CSV/TSV file')
    parser.add_argument('--audio_dir', required=True, help='Directory containing audio files referenced by metadata')
    parser.add_argument('--output', default='trained_model.pkl', help='Path to save the trained model')
    parser.add_argument('--file_column', default='file', help='Column name that contains audio file names')
    parser.add_argument('--label_column', default='label', help='Column name that contains labels (fake/real)')
    args = parser.parse_args()

    print('Loading dataset...')
    X, y, paths = load_dataset(
        args.metadata,
        args.audio_dir,
        file_column=args.file_column,
        label_column=args.label_column
    )

    print(f'Loaded {len(y)} examples from dataset.')
    print('Training classifier...')
    model = train_classifier(X, y)
    save_model(model, args.output)
    print(f'Trained model saved to {args.output}')


if __name__ == '__main__':
    main()
