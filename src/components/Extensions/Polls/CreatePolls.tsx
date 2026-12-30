import React, { useState, useEffect, useRef } from 'react';
import { CometChat } from '@cometchat/chat-sdk-javascript';
import { PollsConstants } from './PollsConstants';
import {getLocalizedString} from '../../../resources/CometChatLocalize/cometchat-localize';
import { CometChatUIKitConstants } from '../../../constants/CometChatUIKitConstants';
import { CometChatButton } from '../../BaseComponents/CometChatButton/CometChatButton';
import { MessageStatus } from '../../../Enums/Enums';
import { CometChatMessageEvents } from '../../../events/CometChatMessageEvents';


interface CreatePollProps {
  /** 
    * Title for the poll creation form.
    * Optional, defaults to localized "CREATE_POLL".
    */
  title?: string;

  /** 
   * User object if the poll is directed to a specific user.
   * Optional.
   */
  user?: CometChat.User;

  /** 
   * Group object if the poll is directed to a specific group.
   * Optional.
   */
  group?: CometChat.Group;

  /** 
   * Callback function to be called when the close button is clicked.
   * Optional.
   */
  ccCloseClicked?: () => void;

  /** 
   * The message that is being replied to. 
  */
  replyToMessage?: CometChat.BaseMessage | null;

  /** 
   * Default number of answer options to display initially.
   * Optional, defaults to 3.
   */
  defaultAnswers?: number;

  /** 
   * Placeholder text for the poll question input field.
   * Optional, defaults to localized "QUESTION".
   */
  questionPlaceholderText?: string;

  /** 
   * Placeholder text for the answer input fields.
   * Optional, defaults to localized "ANSWER".
   */
  answerPlaceholderText?: string;

  /** 
   * Help text for the answer input fields.
   * Optional, defaults to localized "SET_THE_ANSWERS".
   */
  answerHelpText?: string;

  /** 
   * Text to display for adding additional answer options.
   * Optional, defaults to localized "ADD_ANOTHER_ANSWER".
   */
  addAnswerText?: string;

  /** 
   * URL of the add answer icon image.
   * Optional, defaults to a predefined plus icon.
   */
  addAnswerIconURL?: string;

  /** 
   * Text to display on the create poll button.
   * Optional, defaults to localized "CREATE".
   */
  createPollButtonText?: string;
}

/**
 * CreatePoll component that provides a form to create a new poll.
 * 
 * @param {CreatePollProps} props - The props for the component.
 * @returns {JSX.Element} The rendered CreatePoll component.
 */
const CreatePoll: React.FC<CreatePollProps> = ({
  title = getLocalizedString('polls_title'),
  user,
  group,
  ccCloseClicked,
  replyToMessage,
  defaultAnswers = 2,
  questionPlaceholderText = getLocalizedString('polls_question_placeholder'),
  answerPlaceholderText = getLocalizedString('polls_add_placeholder'),
  answerHelpText = getLocalizedString('polls_options'),
  addAnswerText = getLocalizedString('polls_add_option_button'),
  createPollButtonText = getLocalizedString('polls_create_button'),
}) => {
  const [inputQuestion, setInputQuestion] = useState('');
  const [inputOptionItems, setInputOptionItems] = useState<{ key: string; value: string }[]>([]);
  const [isErrorOrWarning, setIsErrorOrWarning] = useState(false);
  const [errorText, setErrorText] = useState("")
  const [isLoading, setIsLoading] = useState(false);
  const [isCreatePollEnabled, setIsCreatePollEnabled] = useState(false);
  const optionsContainerRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  const [type, setType] = useState<string>('');

  useEffect(() => {
    const initializeOptions = () => {
      setInputOptionItems(Array.from({ length: defaultAnswers }, () => ({ key: '', value: '' })));
    };

    if (user) {
      setType(CometChatUIKitConstants.MessageReceiverType.user);
    } else if (group) {
      setType(CometChatUIKitConstants.MessageReceiverType.group);
    }

    initializeOptions();
  }, [user, group, defaultAnswers]);

useEffect(()=> {
  if(inputOptionItems.length >=12) {
    setIsErrorOrWarning(true);
    setErrorText(getLocalizedString("polls_limit_reached"))
  }else {
    setIsErrorOrWarning(false);
    setErrorText("")
  }
},[inputOptionItems.length])

useEffect(()=> {
  const inputValue = inputOptionItems.map((item) => item.value).filter((value) => value !== '');
  if(inputValue.length >=2 && !(inputQuestion.trim().length === 0)) {
    setIsCreatePollEnabled(true)
  }else {
    setIsCreatePollEnabled(false)
  }

},[inputQuestion,inputOptionItems])

  /**
   * Adds a new option to the poll form.
   */
  const addPollOption = () => {
    setInputOptionItems((prevItems) => [...prevItems, { key: '', value: '' }]);
    // After state update, scroll to bottom and focus the new input
    requestAnimationFrame(() => {
      const container = optionsContainerRef.current;
      if (container) {
        container.scrollTop = container.scrollHeight;
        const inputs = container.querySelectorAll<HTMLInputElement>('.cometchat-create-poll__body-option-input');
        inputs[inputs.length - 1]?.focus();
      }
    });
  };

  /**
   * Removes an option from the poll form.
   * 
   * @param {number} index - The index of the option to remove.
   */
  const removePollOption = (index: number) => {
    setInputOptionItems((prevItems) => prevItems.filter((_, i) => i !== index));
  };

  /**
  * Creates the poll and submits.
  * 
  * @returns {boolean} Returns true if the poll creation is initiated, false if there's an error.
  */
  const createPoll = (): boolean => {

    const inputValue = inputOptionItems.map((item) => item.value).filter((value) => value !== '');
    if (inputQuestion.trim().length === 0 || inputValue.length!==inputOptionItems.length) {
      setIsErrorOrWarning(true);
      setErrorText(getLocalizedString("polls_required_fields_warning"))
      return false;
    }
    setIsLoading(true)
    setIsErrorOrWarning(false);

    const receiverId =
      type === CometChat.RECEIVER_TYPE.USER
        ? user?.getUid() ?? (user as any)?.uid
        : group?.getGuid() ?? (group as any)?.guid;


    let optionList: any[] = [
      ...inputValue
    ];
    const payload: any = {
      question: inputQuestion,
      options: optionList,
      receiver: receiverId,
      receiverType: type,
    };

    if (replyToMessage) {
      payload.quotedMessageId = replyToMessage.getId();
    }

    CometChat.callExtension(PollsConstants.polls, PollsConstants.post, PollsConstants.v2_create, payload)
      .then((response: any) => {
        setIsLoading(false)
        if (response?.success) {
          ccCloseClicked?.();
          if(replyToMessage){
            CometChatMessageEvents.ccReplyToMessage.next({message: replyToMessage, status: MessageStatus.success});
          }
        }
      })
      .catch(() => {
        setIsLoading(false)
        setIsErrorOrWarning(true);
        setErrorText(getLocalizedString("polls_error"))
      });

    return true;
  };

  // Focus the first focusable element when the dialog mounts
  useEffect(() => {
    requestAnimationFrame(() => {
      const dialog = dialogRef.current;
      if (dialog) {
        const first = dialog.querySelector<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        first?.focus();
      }
    });
  }, []);

  // Focus trap handler for the dialog
  const handleDialogKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Escape') {
      ccCloseClicked?.();
      return;
    }
    if (e.key !== 'Tab') return;
    const dialog = dialogRef.current;
    if (!dialog) return;
    const focusable = dialog.querySelectorAll<HTMLElement>(
      'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
    );
    if (focusable.length === 0) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (e.shiftKey) {
      if (document.activeElement === first) {
        e.preventDefault();
        last.focus();
      }
    } else {
      if (document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  };

  return (
    <div className="cometchat" style={{width:"fit-content",height:"fit-content"}}>
      <div
        className="cometchat-create-poll"
        role="dialog"
        aria-modal="true"
        aria-labelledby="cometchat-create-poll-title"
        ref={dialogRef}
        onKeyDown={handleDialogKeyDown}
      >
        <div className="cometchat-create-poll__header">
          <div className="cometchat-create-poll__header-title" id="cometchat-create-poll-title">
            {title}
          </div>
          <button
            data-mixpanel-action="cancel-create-poll"
            className="cometchat-create-poll__header-close-icon-wrapper"
            onClick={() => ccCloseClicked && ccCloseClicked()}
            aria-label="Close poll creation"
            type="button"
          >
            <span className="cometchat-create-poll__header-close-icon" aria-hidden="true" />
          </button>
        </div>
        <div className="cometchat-create-poll__body">
          <div className="cometchat-create-poll__body-question">
            <label className="cometchat-create-poll__body-question-title" htmlFor="cometchat-create-poll-question">
              {getLocalizedString("polls_question")}
            </label>
            <input
              data-mixpanel-action="edit-poll-question"
              id="cometchat-create-poll-question"
              className="cometchat-create-poll__body-question-input"
              type="text"
              placeholder={questionPlaceholderText}
              value={inputQuestion}
              onChange={(e) => setInputQuestion(e.target.value)}
              aria-required="true"
              aria-describedby={isErrorOrWarning ? "cometchat-create-poll-error" : undefined}
            />
          </div>

          <div className="cometchat-create-poll__body-options-wrapper">
            <div className="cometchat-create-poll__body-options-title" id="cometchat-create-poll-options-label">
              {answerHelpText}
            </div>
            <div className="cometchat-create-poll__body-options" ref={optionsContainerRef} role="group" aria-labelledby="cometchat-create-poll-options-label">
              {inputOptionItems.map((option, i) => (
                <div key={i} className="cometchat-create-poll__body-option">
                  <input
                    data-mixpanel-action="edit-poll-option"
                    className="cometchat-create-poll__body-option-input"
                    type="text"
                    placeholder={answerPlaceholderText}
                    aria-label={`${answerPlaceholderText} ${i + 1}`}
                    aria-required={i < 2 ? "true" : undefined}
                    aria-describedby={isErrorOrWarning ? "cometchat-create-poll-error" : undefined}
                    value={option.value}
                    onChange={(e) =>
                      setInputOptionItems((prevItems) =>
                        prevItems.map((item, index) => (index === i ? { ...item, value: e.target.value } : item))
                      )
                    }

                  />
                  {i > 1 &&
                    <button
                      data-mixpanel-action="remove-poll-option"
                      className="cometchat-create-poll__body-option-remove-wrapper"
                      onClick={() => removePollOption(i)}
                      aria-label={`Remove option ${i + 1}`}
                      type="button"
                    >
                      <span className="cometchat-create-poll__body-option-remove-button" aria-hidden="true" />
                    </button>
                  }
                </div>
              ))}
            </div>
          </div>
        
        </div>
        <div className='cometchat-create-poll__footer'>
            {inputOptionItems.length < 12 && (
              <button
                data-mixpanel-action="add-poll-option"
                className="cometchat-create-poll__body-options-add-button"
                type="button"
                onClick={addPollOption}>+ {addAnswerText}
              </button>
            )}
            {isErrorOrWarning && <div className='cometchat-create-poll__error' role='alert' id='cometchat-create-poll-error'>
              <div className='cometchat-create-poll__error-icon' aria-hidden='true'></div>
              <div className='cometchat-create-poll__error-text'>
              {errorText}
              </div>
            
            </div>
            }
            <div    className={`cometchat-create-poll__button ${!isCreatePollEnabled ? "cometchat-create-poll__button-disabled" : " "}`}>
            <CometChatButton
              data-mixpanel-action="create-poll"
              onClick={createPoll} disabled={!isCreatePollEnabled} isLoading={isLoading && isCreatePollEnabled} text={createPollButtonText}/>
            </div>
    
          </div>
      </div>
    </div>
  );
};

export { CreatePoll };