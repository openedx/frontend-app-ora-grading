import { useMemo } from 'react';
import moment from 'moment';

import {
  DataTable,
  TextFilter,
  MultiSelectDropdownFilter,
} from '@openedx/paragon';
import { useIntl } from '@openedx/frontend-base';

import { gradingStatuses, submissionFields } from '@src/data/services/lms/constants';
import lmsMessages from '@src/data/services/lms/messages';

import { useGrading, useOraMetadata, useSubmissionsList } from '@src/data/hooks';

import StatusBadge from '@src/components/StatusBadge';
import FilterStatusComponent from './FilterStatusComponent';
import TableAction from './TableAction';
import SelectedBulkAction from './SelectedBulkAction';

import messages from './messages';

const formatDate = ({ value }) => {
  const date = new Date(moment(value));
  return date.toLocaleString();
};

const formatGrade = ({ value: score }) => (
  score === null ? '-' : `${score.pointsEarned}/${score.pointsPossible}`
);

const formatStatus = ({ value }) => (<StatusBadge status={value} />);

// Stable references: DataTable rebuilds its table when these change.
const defaultColumnValues = { Filter: TextFilter };
const initialState = { pageSize: 10, pageIndex: 0 };

/**
 * <SubmissionsTable />
 */
export const SubmissionsTable = () => {
  const intl = useIntl();
  const { isIndividual } = useOraMetadata();
  const { listData } = useSubmissionsList();
  const { openReview } = useGrading();

  // Memoized so that DataTable does not rebuild its rows on every keystroke in the review modal,
  // which re-renders every grading context consumer.
  const columns = useMemo(() => {
    const translate = (...args) => intl.formatMessage(...args);
    const gradeStatusOptions = Object.keys(gradingStatuses).map(statusKey => ({
      name: translate(lmsMessages[gradingStatuses[statusKey]]),
      value: gradingStatuses[statusKey],
    }));
    return [
      {
        Header: translate(isIndividual ? messages.username : messages.teamName),
        accessor: isIndividual ? submissionFields.username : submissionFields.teamName,
      },
      {
        Header: translate(isIndividual
          ? messages.learnerSubmissionDate
          : messages.teamSubmissionDate),
        accessor: submissionFields.dateSubmitted,
        Cell: formatDate,
        disableFilters: true,
      },
      {
        Header: translate(messages.grade),
        accessor: submissionFields.score,
        Cell: formatGrade,
        disableFilters: true,
      },
      {
        Header: translate(messages.gradingStatus),
        accessor: submissionFields.gradingStatus,
        Cell: formatStatus,
        Filter: MultiSelectDropdownFilter,
        filter: 'includesValue',
        filterChoices: gradeStatusOptions,
      },
    ];
  }, [intl, isIndividual]);

  const handleViewAllResponsesClick = (data) => () => {
    const getSubmissionUUID = (row) => row.original.submissionUUID;
    openReview(data.map(getSubmissionUUID));
  };

  if (!listData.length) {
    return null;
  }

  return (
    <div className="submissions-table">
      <DataTable
        data-testid="data-table"
        isFilterable
        FilterStatusComponent={FilterStatusComponent}
        numBreakoutFilters={2}
        defaultColumnValues={defaultColumnValues}
        isSelectable
        isSortable
        isPaginated
        itemCount={listData.length}
        initialState={initialState}
        data={listData}
        tableActions={[
          <TableAction key="view-all" handleClick={handleViewAllResponsesClick} />,
        ]}
        bulkActions={[
          <SelectedBulkAction key="view-selected" handleClick={handleViewAllResponsesClick} />,
        ]}
        columns={columns}
      >
        <DataTable.TableControlBar />
        <DataTable.Table />
        <DataTable.TableFooter />
      </DataTable>
    </div>
  );
};

export default SubmissionsTable;
