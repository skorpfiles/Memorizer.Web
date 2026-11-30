import { useState } from 'react';
import SectionElement from '../QuestionnairesListPanel/SectionElement';
import DeleteIcon from '../QuestionnairesListPanel/delete.png';
import styles from '../QuestionnairesListPanel/Questionnaire.module.css';

function Label(props) {
    const [mouseOnElement, setMouseOnElement] = useState(false);

    return (
        <SectionElement>
            <div
                onMouseEnter={() => setMouseOnElement(true)}
                onMouseLeave={() => setMouseOnElement(false)}
            >
                {props.name}
                {mouseOnElement && (
                    <div className={styles['over-button-background']}>
                    </div>
                )}
                {mouseOnElement && (
                    <button
                        type='button'
                        className={styles['over-button-icon']}
                        onClick={props.deleteLabel}
                    >
                        <img src={DeleteIcon} alt={`Remove label ${props.name}`} title='Remove the label' width='12px' />
                    </button>
                )}
            </div>
        </SectionElement>
    );
}

export default Label;
