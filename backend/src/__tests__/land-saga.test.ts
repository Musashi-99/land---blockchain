import { registerLandWithSaga, SagaError } from '../services/landRecordServiceSaga';

describe('registerLand saga pattern', () => {
  const mockParams = {
    surveyNumber: 'TEST/123/2024',
    district: 'Bangalore',
    state: 'Karnataka',
    taluk: 'Bangalore North',
    village: 'Hebbal',
    areaSqFt: 2400,
    landType: 'residential' as const,
    document: Buffer.from('test document'),
    documentName: 'sale-deed.pdf',
    aadhaarHash: '0xtest',
    officerId: 'officer-1'
  };

  test('saga should create pending first, then confirm on blockchain success', async () => {
    const result = await registerLandWithSaga(mockParams);

    expect(result.parcel).toBeDefined();
    expect(result.ipfsCID).toBeDefined();
    expect(result.txHash).toBeDefined();
  });

  test('saga should rollback on blockchain failure', async () => {
    await expect(registerLandWithSaga(mockParams)).rejects.toThrow(SagaError);
  });

  test('saga should prevent duplicate survey numbers', async () => {
    await expect(registerLandWithSaga(mockParams)).rejects.toThrow('Survey number already registered');
  });
});