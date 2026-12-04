import nltk
from nltk.tokenize import word_tokenize
from nltk.corpus import stopwords
from nltk.stem import WordNetLemmatizer

EXTRA_WORDS = {'product', 'item', 'one', 'bought', 'get', 'got'}
lemmatizer = WordNetLemmatizer()


def process_text(cleaned_text: str, lemmatize: bool = True) -> dict:
    stop_words = set(stopwords.words("english")) | EXTRA_WORDS
    tokens = word_tokenize(cleaned_text.lower(), preserve_line=True)
    operations = ["tokenized"]

    tokens_no_stop = [t for t in tokens if t.isalpha() and t not in stop_words and len(t) > 2]
    operations.append("stopwords_removed")

    lemmatized = [lemmatizer.lemmatize(t) for t in tokens_no_stop] if lemmatize else tokens_no_stop
    if lemmatize:
        operations.append("lemmatized")

    return {
        "tokens": tokens,
        "tokens_filtered": tokens_no_stop,
        "lemmatized": lemmatized,
        "keywords": lemmatized[:20],
        "operations": operations,
        "word_count": len(tokens),
        "processed_word_count": len(lemmatized),
    }
