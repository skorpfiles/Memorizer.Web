import { useState } from 'react';
import { useController } from 'react-hook-form';
import Label from './Label';
import AddButton from '../QuestionnairesListPanel/AddButton';
import styles from './LabelsListPanel.module.css';

function LabelsListPanel() {
    const { field: { value: labels, onChange: setLabels } } = useController({ name: 'labels' });
    const [newLabel, setNewLabel] = useState('');
    const [errorMessage, setErrorMessage] = useState(null);

    const currentLabels = labels ?? [];

    const addLabel = () => {
        const trimmedLabel = newLabel.trim();
        if (trimmedLabel === '') {
            return;
        }
        if (currentLabels.includes(trimmedLabel)) {
            setErrorMessage('This label is already in the list.');
            return;
        }
        setLabels([...currentLabels, trimmedLabel]);
        setNewLabel('');
        setErrorMessage(null);
    };

    const deleteLabel = (label) => setLabels(currentLabels.filter(item => item !== label));

    const handleKeyDown = (event) => {
        if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
            event.preventDefault(); //do not submit the whole form
            addLabel();
        }
    };

    return (
        <div>
            <div className='panel-for-flex-wrap-elements border-radius-small display-flex' id='labelsListPanel'>
                {currentLabels.map(label => (<Label key={label} name={label} deleteLabel={() => deleteLabel(label)} />))}
                <input
                    type='text'
                    id='newLabel'
                    aria-label='New label'
                    placeholder='Type a label and press Enter'
                    className={`border-radius-small font--main-for-controls ${styles['new-label-input']}`}
                    value={newLabel}
                    onChange={event => {
                        setNewLabel(event.target.value);
                        setErrorMessage(null);
                    }}
                    onKeyDown={handleKeyDown}
                />
                <AddButton onClick={addLabel} />
            </div>
            {errorMessage && (
                <div className='validation-label'>{errorMessage}</div>
            )}
        </div>
    );
}

export default LabelsListPanel;
