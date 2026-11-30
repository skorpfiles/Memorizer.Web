import { useFieldArray, useFormContext } from 'react-hook-form';
import DeleteIcon from '../QuestionnairesListPanel/delete.png';
import styles from './LabelsListPanel.module.css';

const LABELS_FIELD_NAME = 'labels';

function LabelsListPanel() {
    const { register, formState: { errors } } = useFormContext();
    const { fields, append, remove } = useFieldArray({ name: LABELS_FIELD_NAME });

    return (
        <div id='labelsListPanel' className='column'>
            {fields.length === 0 && (
                <div className={styles['empty-note']}>No labels added.</div>
            )}
            {fields.map((field, index) => {
                const inputId = `label_${field.id}`;
                const errorMessage = errors[LABELS_FIELD_NAME]?.[index]?.name?.message;
                return (
                    <div key={field.id} className={styles['label-item']}>
                        <div className='row'>
                            <input
                                type='text'
                                id={inputId}
                                aria-label={`Label ${index + 1}`}
                                placeholder='Label name'
                                className='main-text-box border-radius-small font--main-for-controls flex-all-free-space'
                                {...register(`${LABELS_FIELD_NAME}.${index}.name`, {
                                    validate: value => (value ?? '').trim() !== '' || 'Label name is required.'
                                })}
                            />
                            <button
                                type='button'
                                className={styles['delete-button']}
                                title='Remove the label'
                                onClick={() => remove(index)}
                            >
                                <img src={DeleteIcon} alt='Remove the label' width='12px' />
                            </button>
                        </div>
                        {errorMessage && (
                            <div className='validation-label'>{errorMessage}</div>
                        )}
                    </div>
                );
            })}
            <div className={styles['add-button-row']}>
                <button
                    type='button'
                    className='main-flex-wrap-label font--main-for-controls'
                    onClick={() => append({ name: '' })}
                >
                    + Add label
                </button>
            </div>
        </div>
    );
}

export default LabelsListPanel;
