import pandas as pd
import numpy as np
from sklearn.preprocessing import LabelEncoder, StandardScaler

# 1. Load the dataset
df = pd.read_csv('accident_prediction_india.csv')

def preprocess_accident_data(df):
    # --- A. Data Cleaning ---
    
    # Standardize string columns (Remove spaces and fix casing)
    str_cols = df.select_dtypes(include=['object']).columns
    for col in str_cols:
        df[col] = df[col].astype(str).str.strip()

    # Handle Missing Values
    # Filling 'nan' strings or actual nulls with 'Unknown'
    df['Traffic Control Presence'] = df['Traffic Control Presence'].replace('nan', 'Unknown').fillna('Unknown')
    df['Driver License Status'] = df['Driver License Status'].replace('nan', 'Unknown').fillna('Unknown')
    
    # --- B. Feature Engineering (Temporal) ---

    # Convert Time of Day to Hour
    df['Time of Day'] = pd.to_datetime(df['Time of Day'], format='%H:%M', errors='coerce')
    df['Hour'] = df['Time of Day'].dt.hour.fillna(0).astype(int)

    # Create Time Categories
    def get_time_category(hour):
        if 5 <= hour < 12: return 'Morning'
        elif 12 <= hour < 17: return 'Afternoon'
        elif 17 <= hour < 21: return 'Evening'
        else: return 'Night'
    
    df['Time Category'] = df['Hour'].apply(get_time_category)

    # --- C. Categorical Encoding ---

    # Binary Encoding (0 and 1)
    le = LabelEncoder()
    df['Alcohol Involvement'] = le.fit_transform(df['Alcohol Involvement']) # Yes/No -> 1/0
    df['Driver Gender'] = le.fit_transform(df['Driver Gender']) # Male/Female -> 1/0

    # One-Hot Encoding for Multi-category columns
    # We choose columns important for the dashboard/model
    cols_to_encode = ['Weather Conditions', 'Road Type', 'Road Condition', 'Accident Severity']
    df = pd.get_dummies(df, columns=cols_to_encode, prefix=cols_to_encode)

    # --- D. Numerical Scaling ---

    scaler = StandardScaler()
    # Scaling Age and Speed Limit
    df[['Driver Age', 'Speed Limit (km/h)']] = scaler.fit_transform(df[['Driver Age', 'Speed Limit (km/h)']])

    # --- E. Final Cleanup ---
    
    # Drop the original Time of Day as we have 'Hour' and 'Time Category'
    df = df.drop(columns=['Time of Day', 'City Name']) 
    
    return df

# Apply Preprocessing
cleaned_df = preprocess_accident_data(df)

# Save the cleaned data for your Dashboard or Vercel project
cleaned_df.to_csv('cleaned_accident_data.csv', index=False)

print("Preprocessing Complete!")
print(f"Original Shape: {df.shape} | Cleaned Shape: {cleaned_df.shape}")
print("\nFirst 5 rows of cleaned data:")
print(cleaned_df.head())